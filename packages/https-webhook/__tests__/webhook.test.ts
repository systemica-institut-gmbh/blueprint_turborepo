import { describe, it, expect } from "bun:test";
import { createWebhookRoute } from "../src/routes/webhook";
import { createWebhookHandler } from "../src/services/webhook";
import { verifySignature, signPayload } from "../src/utils/signatures";

const secret = "test-secret";

function makeSignature(payload: object, timestamp: number) {
  const body = JSON.stringify(payload);
  const signature = signPayload(secret, body, timestamp);
  return { body, signature };
}

function createDeferred<T = void>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("webhook handler", () => {
  it("accepts valid payload and marks idempotent", async () => {
    const payload = {
      task_id: "task-1",
      status: "ok",
      message: "done",
      filename: "file.pdf",
      download_url: "https://example.com/files/task-1",
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "abc",
    };
    const timestamp = Math.floor(Date.now() / 1000);
    const { body, signature } = makeSignature(payload, timestamp);

    const seen: string[] = [];
    const handler = createWebhookHandler({
      secret,
      onEvent: async (p) => {
        expect(p.task_id).toBe("task-1");
      },
      checkDuplicate: async (id) => seen.includes(id),
      markDuplicate: async (id) => {
        seen.push(id);
      },
    });

    const res = await handler(
      body,
      {
        "x-fileapi-signature": signature,
        "x-fileapi-timestamp": timestamp.toString(),
      },
      { headers: {}, method: "POST" },
    );
    expect(res.status).toBe(200);
    expect(seen).toContain("abc");
  });

  it("accepts signature headers regardless of casing", async () => {
    const payload = {
      task_id: "task-header",
      status: "ok" as const,
      message: null,
      filename: null,
      download_url: null,
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "header-case",
    };
    const { body, signature } = makeSignature(payload, payload.timestamp);
    const handler = createWebhookHandler({
      secret,
      onEvent: async () => {},
    });

    const res = await handler(
      body,
      {
        "X-FILEAPI-SIGNATURE": signature,
        "X-FILEAPI-TIMESTAMP": payload.timestamp.toString(),
      },
      { headers: {}, method: "POST" },
    );

    expect(res.status).toBe(200);
  });

  it("rejects invalid signature", async () => {
    const payload = {
      task_id: "task-1",
      status: "ok",
      message: "done",
      filename: "file.pdf",
      download_url: "https://example.com/files/task-1",
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "abc",
    };
    const timestamp = Math.floor(Date.now() / 1000);
    const { body } = makeSignature(payload, timestamp);

    const handler = createWebhookHandler({
      secret,
      onEvent: async () => {},
    });

    const res = await handler(
      body,
      {
        "x-fileapi-signature": "invalid",
        "x-fileapi-timestamp": timestamp.toString(),
      },
      { headers: {}, method: "POST" },
    );
    expect(res.status).toBe(400);
  });

  it("rejects payloads with empty idempotency key", async () => {
    const payload = {
      task_id: "task-empty",
      status: "ok" as const,
      message: null,
      filename: null,
      download_url: null,
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "",
    };
    const { body, signature } = makeSignature(payload, payload.timestamp);
    const handler = createWebhookHandler({
      secret,
      onEvent: async () => {},
    });

    const res = await handler(
      body,
      {
        "x-fileapi-signature": signature,
        "x-fileapi-timestamp": payload.timestamp.toString(),
      },
      { headers: {}, method: "POST" },
    );

    expect(res.status).toBe(400);
  });

  it("returns 400 for invalid JSON and logs the failure", async () => {
    const body = "{";
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signPayload(secret, body, timestamp);
    const errors: Array<{ reason: string }> = [];

    const handler = createWebhookHandler({
      secret,
      onEvent: async () => {
        throw new Error("should not run");
      },
      logger: {
        onError: (ctx) => {
          errors.push({ reason: ctx.reason });
        },
      },
    });

    const res = await handler(
      body,
      {
        "x-fileapi-signature": signature,
        "x-fileapi-timestamp": timestamp.toString(),
      },
      { headers: {}, method: "POST" },
    );

    expect(res.status).toBe(400);
    expect(errors.some((e) => e.reason === "invalid-json")).toBe(true);
  });

  it("prevents concurrent duplicate deliveries via reservation", async () => {
    const payload = {
      task_id: "task-race",
      status: "ok" as const,
      message: null,
      filename: null,
      download_url: null,
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "race",
    };
    const { body, signature } = makeSignature(payload, payload.timestamp);
    const headers = {
      "x-fileapi-signature": signature,
      "x-fileapi-timestamp": payload.timestamp.toString(),
    } as const;

    let deliveries = 0;
    const latch = createDeferred<void>();
    const handler = createWebhookHandler({
      secret,
      onEvent: async () => {
        deliveries += 1;
        await latch.promise;
      },
    });

    const firstResponsePromise = handler(body, headers, {
      headers: {},
      method: "POST",
    });
    const secondResponse = await handler(body, headers, {
      headers: {},
      method: "POST",
    });

    expect(secondResponse.status).toBe(200);
    expect(deliveries).toBe(1);

    latch.resolve();
    const firstResponse = await firstResponsePromise;

    expect(firstResponse.status).toBe(200);
    expect(deliveries).toBe(1);
  });

  it("accepts array headers by selecting the first string entry", async () => {
    const payload = {
      task_id: "task-array",
      status: "ok" as const,
      message: null,
      filename: null,
      download_url: null,
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "array",
    };
    const timestamp = Math.floor(Date.now() / 1000);
    const body = JSON.stringify(payload);
    const signature = signPayload(secret, body, timestamp);

    const handler = createWebhookHandler({
      secret,
      onEvent: async () => {},
    });

    const res = await handler(
      body,
      {
        "x-fileapi-signature": [" ", signature, "ignored"],
        "x-fileapi-timestamp": ["  " + timestamp.toString(), "old"],
      },
      { headers: {}, method: "POST" },
    );

    expect(res.status).toBe(200);
  });

  it("deduplicates repeated payloads with the default cache", async () => {
    const payload = {
      task_id: "task-default",
      status: "ok" as const,
      message: null,
      filename: null,
      download_url: null,
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "dup",
    };
    const { body, signature } = makeSignature(payload, payload.timestamp);
    const headers = {
      "x-fileapi-signature": signature,
      "x-fileapi-timestamp": payload.timestamp.toString(),
    };

    let deliveries = 0;
    const handler = createWebhookHandler({
      secret,
      onEvent: async () => {
        deliveries += 1;
      },
    });

    const first = await handler(body, headers, {
      headers: {},
      method: "POST",
    });
    const second = await handler(body, headers, {
      headers: {},
      method: "POST",
    });

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(deliveries).toBe(1);
  });

  it("releases reserved duplicate state when handler fails", async () => {
    const payload = {
      task_id: "task-release",
      status: "ok" as const,
      message: null,
      filename: null,
      download_url: null,
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "release",
    };
    const { body, signature } = makeSignature(payload, payload.timestamp);
    const headers = {
      "x-fileapi-signature": signature,
      "x-fileapi-timestamp": payload.timestamp.toString(),
    } as const;

    const store = new Map<string, "reserved" | "committed">();
    let shouldFail = true;
    const successEvents: Array<boolean> = [];

    const handler = createWebhookHandler({
      secret,
      reserveDuplicate: async (id) => {
        if (store.has(id)) {
          return { duplicate: true };
        }
        store.set(id, "reserved");
        return { duplicate: false };
      },
      releaseDuplicate: async (id) => {
        store.delete(id);
      },
      markDuplicate: async (id) => {
        store.set(id, "committed");
      },
      onEvent: async () => {
        successEvents.push(!shouldFail);
        if (shouldFail) {
          shouldFail = false;
          throw new Error("boom");
        }
      },
    });

    const failure = await handler(body, headers, {
      headers: {},
      method: "POST",
    });
    expect(failure.status).toBe(500);
    expect(store.size).toBe(0);

    const success = await handler(body, headers, {
      headers: {},
      method: "POST",
    });
    expect(success.status).toBe(200);
    expect(store.get(payload.idempotency_key)).toBe("committed");
    expect(successEvents.length).toBe(2);
  });

  it("expires cache entries after configured TTL", async () => {
    const payload = {
      task_id: "task-expire",
      status: "ok" as const,
      message: null,
      filename: null,
      download_url: null,
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "expire",
    };
    const { body, signature } = makeSignature(payload, payload.timestamp);
    const headers = {
      "x-fileapi-signature": signature,
      "x-fileapi-timestamp": payload.timestamp.toString(),
    };

    let deliveries = 0;
    const handler = createWebhookHandler({
      secret,
      idempotencyTtlSeconds: 0,
      idempotencyCacheSweepMs: 0,
      onEvent: async () => {
        deliveries += 1;
      },
    });

    const first = await handler(body, headers, { headers: {}, method: "POST" });
    const second = await handler(body, headers, {
      headers: {},
      method: "POST",
    });

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(deliveries).toBe(2);
  });

  it("evicts oldest entries when cache exceeds max size", async () => {
    const timestamp = Math.floor(Date.now() / 1000);
    const basePayload = {
      status: "ok" as const,
      message: null,
      filename: null,
      download_url: null,
      timestamp,
    };

    const makeRequest = (idempotency_key: string) => {
      const payload = {
        ...basePayload,
        task_id: `task-${idempotency_key}`,
        idempotency_key,
      };
      const { body, signature } = makeSignature(payload, timestamp);
      return {
        body,
        headers: {
          "x-fileapi-signature": signature,
          "x-fileapi-timestamp": timestamp.toString(),
        },
      } as const;
    };

    let deliveries: string[] = [];
    const handler = createWebhookHandler({
      secret,
      idempotencyCacheMaxEntries: 1,
      onEvent: async (payload) => {
        deliveries.push(payload.idempotency_key);
      },
    });

    const first = makeRequest("oldest");
    const second = makeRequest("newest");

    const firstResponse = await handler(first.body, first.headers, {
      headers: {},
      method: "POST",
    });
    const secondResponse = await handler(second.body, second.headers, {
      headers: {},
      method: "POST",
    });
    const replayOldest = await handler(first.body, first.headers, {
      headers: {},
      method: "POST",
    });

    expect(firstResponse.status).toBe(200);
    expect(secondResponse.status).toBe(200);
    expect(replayOldest.status).toBe(200);
    expect(deliveries).toEqual(["oldest", "newest", "oldest"]);
  });

  it("passes ttl info and handler failures to logger", async () => {
    const payload = {
      task_id: "task-log",
      status: "ok" as const,
      message: null,
      filename: null,
      download_url: null,
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "log",
    };
    const { body, signature } = makeSignature(payload, payload.timestamp);
    const headers = {
      "x-fileapi-signature": signature,
      "x-fileapi-timestamp": payload.timestamp.toString(),
    };

    const successEvents: Array<{
      duplicate: boolean;
      ttlSecondsRemaining?: number;
    }> = [];
    const errorEvents: Array<string> = [];

    const handler = createWebhookHandler({
      secret,
      onEvent: async () => {
        throw new Error("boom");
      },
      logger: {
        onSuccess: ({ duplicate, ttlSecondsRemaining }) => {
          successEvents.push({ duplicate, ttlSecondsRemaining });
        },
        onError: ({ reason }) => {
          errorEvents.push(reason);
        },
      },
    });

    const failure = await handler(body, headers, {
      headers: {},
      method: "POST",
    });

    expect(failure.status).toBe(500);
    expect(errorEvents).toContain("handler-error");

    // mark handler to succeed so we can test duplicate logging
    let deliveries = 0;
    const successHandler = createWebhookHandler({
      secret,
      onEvent: async () => {
        deliveries += 1;
      },
      logger: {
        onSuccess: ({ duplicate, ttlSecondsRemaining }) => {
          successEvents.push({ duplicate, ttlSecondsRemaining });
        },
      },
    });

    const first = await successHandler(body, headers, {
      headers: {},
      method: "POST",
    });
    const second = await successHandler(body, headers, {
      headers: {},
      method: "POST",
    });

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(deliveries).toBe(1);

    const duplicateLog = successEvents.find((entry) => entry.duplicate);
    expect(duplicateLog?.ttlSecondsRemaining).toBeGreaterThan(0);
  });

  it("rejects disallowed HTTP methods", async () => {
    const payload = {
      task_id: "task-method",
      status: "ok" as const,
      message: null,
      filename: null,
      download_url: null,
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "method",
    };
    const { body, signature } = makeSignature(payload, payload.timestamp);
    const headers = {
      "x-fileapi-signature": signature,
      "x-fileapi-timestamp": payload.timestamp.toString(),
    };

    const handler = createWebhookHandler({
      secret,
      onEvent: async () => {},
      allowedMethods: ["POST"],
    });

    const res = await handler(body, headers, {
      headers: {},
      method: "GET",
    });

    expect(res.status).toBe(405);
    expect(res.headers.get("Allow")).toBe("POST");
  });

  it("allows explicit IPs even when private networks are denied", async () => {
    const payload = {
      task_id: "task-ip-allow",
      status: "ok" as const,
      message: null,
      filename: null,
      download_url: null,
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "ip-allow",
    };
    const { body, signature } = makeSignature(payload, payload.timestamp);
    const headers = {
      "x-fileapi-signature": signature,
      "x-fileapi-timestamp": payload.timestamp.toString(),
    };

    const handler = createWebhookHandler({
      secret,
      onEvent: async () => {},
      allowedIps: ["127.0.0.1"],
    });

    const res = await handler(body, headers, {
      headers: {},
      method: "POST",
      cf: { connectingIp: "127.0.0.1" },
    });

    expect(res.status).toBe(200);
  });

  it("normalizes allowlisted IP literals before comparison", async () => {
    const payload = {
      task_id: "task-ip-normalized",
      status: "ok" as const,
      message: null,
      filename: null,
      download_url: null,
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "ip-normalized",
    };
    const { body, signature } = makeSignature(payload, payload.timestamp);
    const headers = {
      "x-fileapi-signature": signature,
      "x-fileapi-timestamp": payload.timestamp.toString(),
    };

    const handler = createWebhookHandler({
      secret,
      onEvent: async () => {},
      allowedIps: ["[2001:db8::1]"],
    });

    const res = await handler(body, headers, {
      headers: {},
      method: "POST",
      remoteAddress: "[2001:db8::1]:1234",
    });

    expect(res.status).toBe(200);
  });

  it("rejects requests from private IPs when not allowlisted", async () => {
    const payload = {
      task_id: "task-ip-deny",
      status: "ok" as const,
      message: null,
      filename: null,
      download_url: null,
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "ip-deny",
    };
    const { body, signature } = makeSignature(payload, payload.timestamp);
    const headers = {
      "x-fileapi-signature": signature,
      "x-fileapi-timestamp": payload.timestamp.toString(),
    };

    const handler = createWebhookHandler({
      secret,
      onEvent: async () => {},
    });

    const res = await handler(body, headers, {
      headers: {},
      method: "POST",
      cf: { connectingIp: "10.0.0.5" },
    });

    expect(res.status).toBe(403);
  });

  it("prefers trusted forwarded headers when provided", async () => {
    const payload = {
      task_id: "task-forwarded",
      status: "ok" as const,
      message: null,
      filename: null,
      download_url: null,
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "forwarded",
    };
    const { body, signature } = makeSignature(payload, payload.timestamp);

    const handler = createWebhookHandler({
      secret,
      onEvent: async () => {},
      allowedIps: ["203.0.113.5"],
      trustedForwardedHeaders: ["x-real-ip"],
    });

    const res = await handler(
      body,
      {
        "x-fileapi-signature": signature,
        "x-fileapi-timestamp": payload.timestamp.toString(),
        "x-real-ip": "203.0.113.5",
        "x-forwarded-for": "10.0.0.1",
      },
      {
        headers: {},
        method: "POST",
        remoteAddress: "10.0.0.1",
      },
    );

    expect(res.status).toBe(200);
  });

  it("treats empty trusted header list as disallowing forwarded headers", async () => {
    const payload = {
      task_id: "task-forwarded-empty",
      status: "ok" as const,
      message: null,
      filename: null,
      download_url: null,
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "forwarded-empty",
    };
    const { body, signature } = makeSignature(payload, payload.timestamp);

    const handler = createWebhookHandler({
      secret,
      allowedIps: ["203.0.113.5"],
      trustedForwardedHeaders: [],
    });

    const res = await handler(
      body,
      {
        "x-fileapi-signature": signature,
        "x-fileapi-timestamp": payload.timestamp.toString(),
        "x-forwarded-for": "203.0.113.5",
      },
      {
        headers: {},
        method: "POST",
        remoteAddress: "10.0.0.1",
      },
    );

    expect(res.status).toBe(403);
    expect(await res.text()).toBe(
      "Forbidden: forwarded headers disabled and no trusted remote IP",
    );
  });
});

describe("verifySignature", () => {
  it("validates HMAC SHA256 signature", async () => {
    const payload = { id: 1 };
    const timestamp = Math.floor(Date.now() / 1000);
    const { body, signature } = makeSignature(payload, timestamp);
    const result = verifySignature({
      secret,
      payload: body,
      signature,
      timestamp,
    });
    expect(result).toBe(true);
  });

  it("rejects mismatched signature", async () => {
    const payload = { id: 1 };
    const timestamp = Math.floor(Date.now() / 1000);
    const result = verifySignature({
      secret,
      payload: JSON.stringify(payload),
      signature: "nope",
      timestamp,
    });
    expect(result).toBe(false);
  });
});

describe("webhook route", () => {
  it("normalizes object headers and invokes handler", async () => {
    const payload = {
      task_id: "task-route",
      status: "ok" as const,
      message: null,
      filename: null,
      download_url: null,
      timestamp: Math.floor(Date.now() / 1000),
      idempotency_key: "route",
    };
    const body = JSON.stringify(payload);
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signPayload(secret, body, timestamp);

    let handled = false;
    const route = createWebhookRoute({
      secret,
      onEvent: async (p) => {
        handled = p.idempotency_key === "route";
      },
    });

    const res = await route({
      async text() {
        return body;
      },
      headers: {
        "X-Fileapi-Signature": ["  " + signature, "extra"],
        "X-Fileapi-Timestamp": ["  " + timestamp.toString()],
      },
      method: "POST",
    });

    expect(res.status).toBe(200);
    expect(handled).toBe(true);
  });
});
