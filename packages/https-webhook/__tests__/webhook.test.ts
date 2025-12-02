import { beforeEach, describe, expect, it } from "bun:test";
import { z } from "zod";

import { createWebhookRoute } from "../src/routes/webhook";
import type { WebhookHandlerOptions } from "../src/services/webhook";
import { createWebhookHandler } from "../src/services/webhook";
import { signPayload, verifySignature } from "../src/utils/signatures";

const secret = "test-secret";

const payloadSchema = z.object({
  task_id: z.string().min(1),
  status: z.enum(["ok", "error", "malware-detected", "processor-exception"]),
  timestamp: z.number().int(),
  idempotency_key: z.string().min(1),
  message: z.string().nullable().optional(),
  filename: z.string().nullable().optional(),
  download_url: z.string().url().nullable().optional(),
});

type Payload = z.infer<typeof payloadSchema>;

const parsePayload = (body: string): Payload =>
  payloadSchema.parse(JSON.parse(body));

const baseHandlerOptions: WebhookHandlerOptions<Payload> = {
  secret,
  payloadParser: parsePayload,
  getIdempotencyKey: (payload) => payload.idempotency_key,
  signatureHeader: "x-fileapi-signature",
  timestampHeader: "x-fileapi-timestamp",
  onEvent: async () => {},
};

function createHandler(
  overrides: Partial<WebhookHandlerOptions<Payload>> = {},
) {
  const { onEvent, ...rest } = overrides;
  return createWebhookHandler({
    ...baseHandlerOptions,
    ...rest,
    onEvent: onEvent ?? baseHandlerOptions.onEvent,
  });
}

function makeSignedRequest(
  payload: Payload,
  timestamp = Math.floor(Date.now() / 1000),
) {
  const body = JSON.stringify(payload);
  const signature = signPayload(secret, body, timestamp);
  return {
    body,
    headers: {
      "x-fileapi-signature": signature,
      "x-fileapi-timestamp": String(timestamp),
    } as Record<string, string>,
  };
}

type RequestExtras = {
  method?: string;
  headers?: Record<string, string | string[]> | Headers;
  cf?: { connectingIp?: string };
  remoteAddress?: string;
  socket?: { remoteAddress?: string };
};

type TestRequestLike = {
  text(): Promise<string>;
  headers: Record<string, string | string[]> | Headers;
  method?: string;
  cf?: { connectingIp?: string };
  remoteAddress?: string;
  socket?: { remoteAddress?: string };
};

function makeRequestContext(
  body: string,
  extras: RequestExtras = {},
): TestRequestLike {
  const { method, headers = {}, cf, remoteAddress, socket } = extras;

  return {
    async text() {
      return body;
    },
    headers,
    method,
    cf,
    remoteAddress,
    socket,
  };
}

describe("createWebhookHandler", () => {
  let payload: Payload;

  beforeEach(() => {
    payload = {
      task_id: "task-1",
      status: "ok",
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "idempo-1",
      message: null,
      filename: null,
      download_url: null,
    };
  });

  it("processes a valid request and invokes onEvent", async () => {
    let seen: Payload | undefined;
    const handler = createHandler({
      onEvent: async (value) => {
        seen = value;
      },
    });

    const { body, headers } = makeSignedRequest(payload);
    const response = await handler(
      body,
      headers,
      makeRequestContext(body, { method: "POST" }),
    );

    expect(response.status).toBe(200);
    expect(seen?.task_id).toBe(payload.task_id);
  });

  it("rejects requests with invalid signatures", async () => {
    const handler = createHandler();
    const body = JSON.stringify(payload);

    const response = await handler(
      body,
      {
        "x-fileapi-signature": "not-valid",
        "x-fileapi-timestamp": String(payload.timestamp),
      },
      makeRequestContext(body, { method: "POST" }),
    );

    expect(response.status).toBe(400);
    expect(await response.text()).toContain("Invalid signature");
  });

  it("deduplicates payloads via duplicateStore", async () => {
    const seenKeys: string[] = [];
    const handler = createHandler({
      duplicateStore: {
        async checkAndMark(key) {
          if (seenKeys.includes(key)) {
            return { first: false };
          }
          seenKeys.push(key);
          return { first: true };
        },
      },
    });

    const { body, headers } = makeSignedRequest(payload);

    const first = await handler(
      body,
      headers,
      makeRequestContext(body, { method: "POST" }),
    );
    const second = await handler(
      body,
      headers,
      makeRequestContext(body, { method: "POST" }),
    );

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(seenKeys).toHaveLength(1);
  });

  it("enforces allowed HTTP methods", async () => {
    const handler = createHandler({ allowedMethods: ["POST"] });
    const { body, headers } = makeSignedRequest(payload);

    const response = await handler(
      body,
      headers,
      makeRequestContext(body, { method: "GET" }),
    );

    expect(response.status).toBe(405);
    expect(response.headers.get("Allow")).toBe("POST");
  });

  it("blocks private IP addresses when not allowlisted", async () => {
    const handler = createHandler();
    const { body, headers } = makeSignedRequest(payload);

    const response = await handler(
      body,
      headers,
      makeRequestContext(body, {
        method: "POST",
        cf: { connectingIp: "10.0.0.5" },
      }),
    );

    expect(response.status).toBe(403);
  });

  it("allows explicitly allowlisted IP addresses", async () => {
    const handler = createHandler({ allowedIps: ["127.0.0.1"] });
    const { body, headers } = makeSignedRequest(payload);

    const response = await handler(
      body,
      headers,
      makeRequestContext(body, {
        method: "POST",
        cf: { connectingIp: "127.0.0.1" },
      }),
    );

    expect(response.status).toBe(200);
  });
});

describe("createWebhookRoute", () => {
  it("validates the payload and surfaces delivery metadata", async () => {
    let processed = false;
    const route = createWebhookRoute({
      ...baseHandlerOptions,
      payloadSchema,
      onEvent: async () => {
        processed = true;
      },
      deliveryPolicy: {
        followRedirects: { enabled: false },
      },
    });

    const payload: Payload = {
      task_id: "route-1",
      status: "ok",
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "route-key",
      message: null,
      filename: null,
      download_url: null,
    };

    const { body, headers } = makeSignedRequest(payload);
    const request = new Request("https://example.test/webhook", {
      method: "POST",
      headers: new Headers(headers),
      body,
    });

    const response = await route(request);

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json).toEqual({
      status: 200,
      retryable: false,
      ackOnly: false,
      redirectHops: 0,
    });
    expect(processed).toBe(true);
  });

  it("marks retryable failures and normalizes response", async () => {
    let firstCall = true;
    const route = createWebhookRoute({
      ...baseHandlerOptions,
      payloadSchema,
      onEvent: async () => {
        if (firstCall) {
          firstCall = false;
          throw new Error("boom");
        }
      },
      duplicateStore: {
        async checkAndMark() {
          if (firstCall) {
            return { first: true };
          }
          return { first: false };
        },
      },
      deliveryPolicy: {
        followRedirects: { enabled: false },
        retryDecider: (status) => status === 500,
      },
    });

    const payload: Payload = {
      task_id: "retry",
      status: "ok",
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "retry-key",
      message: null,
      filename: null,
      download_url: null,
    };

    const body = JSON.stringify(payload);
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signPayload(secret, body, timestamp);

    const request = new Request("https://example.test/webhook", {
      method: "POST",
      headers: new Headers({
        "x-fileapi-signature": signature,
        "x-fileapi-timestamp": String(timestamp),
        "content-type": "application/json",
      }),
      body,
    });

    const response = await route(request);

    const json = await response.json();
    expect(response.status).toBe(503);
    expect(json).toEqual({
      status: 500,
      retryable: true,
      ackOnly: false,
      redirectHops: 0,
    });
  });
});

describe("signature utilities", () => {
  it("creates a valid signature that verifySignature accepts", () => {
    const payload = JSON.stringify({ id: 1 });
    const timestamp = 1_700_000_000;
    const signature = signPayload(secret, payload, timestamp);

    const valid = verifySignature({
      secret,
      payload,
      signature,
      timestamp,
    });

    expect(valid).toBe(true);
  });

  it("rejects mismatched signatures", () => {
    const payload = JSON.stringify({ id: 1 });
    const valid = verifySignature({
      secret,
      payload,
      signature: "bogus",
      timestamp: 1_700_000_000,
    });

    expect(valid).toBe(false);
  });
});
