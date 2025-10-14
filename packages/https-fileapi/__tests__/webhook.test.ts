import { describe, expect, it } from "bun:test";

import {
  createFileApiWebhookEndpoint,
  registerFileApiWebhookRoute,
  DEFAULT_FILEAPI_WEBHOOK_PATH,
} from "../src/webhooks/fileapi";
import { fileApiWebhookPayloadSchema } from "../src/schemas/fileapi";
import { validateWebhookUrl, WebhookSecurityError } from "../src/utils/webhook";

function createFakeApp() {
  const useCalls: Array<{ path: string; handler: unknown }> = [];
  const postCalls: Array<{ path: string; handlers: unknown[] }> = [];

  return {
    useCalls,
    postCalls,
    use(path: string, handler: unknown) {
      useCalls.push({ path, handler });
      return this;
    },
    post(path: string, ...handlers: unknown[]) {
      postCalls.push({ path, handlers });
      return this;
    },
  };
}

describe("validateWebhookUrl", () => {
  it("accepts https URLs when resolution is skipped", async () => {
    const result = await validateWebhookUrl("https://example.com/callback", {
      skipHostResolution: true,
    });

    expect(result.href).toBe("https://example.com/callback");
  });

  it("rejects non-https URLs", async () => {
    await expect(
      validateWebhookUrl("http://example.com/callback", {
        skipHostResolution: true,
      }),
    ).rejects.toBeInstanceOf(WebhookSecurityError);
  });

  it("rejects private network IPs by default", async () => {
    await expect(
      validateWebhookUrl("https://10.0.0.5/hooks", {
        skipHostResolution: true,
      }),
    ).rejects.toBeInstanceOf(WebhookSecurityError);
  });

  it("allows opt-in private IPs when denyPrivateNetworks is false", async () => {
    const url = await validateWebhookUrl("https://10.0.0.5/hooks", {
      denyPrivateNetworks: false,
      allowedIps: ["10.0.0.5"],
      skipHostResolution: true,
    });

    expect(url.hostname).toBe("10.0.0.5");
  });
});

describe("FileAPI webhook helpers", () => {
  it("registers webhook route with provided path", () => {
    const app = createFakeApp();

    registerFileApiWebhookRoute(
      app as any,
      {
        path: "/api/fileapi/webhook",
        summary: "FileAPI webhook receiver",
        tags: ["fileapi"],
        schema: fileApiWebhookPayloadSchema,
      },
      {
        secret: "shh",
        onEvent: () => {},
      },
    );

    expect(app.postCalls).toHaveLength(1);
    expect(app.postCalls[0]?.path).toBe("/api/fileapi/webhook");
  });

  it("throws when route path is missing", () => {
    const app = createFakeApp();

    expect(() =>
      registerFileApiWebhookRoute(
        app as any,
        {
          path: "",
          summary: "missing path",
          tags: ["fileapi"],
          schema: fileApiWebhookPayloadSchema,
        },
        {
          secret: "shh",
          onEvent: () => {},
        },
      ),
    ).toThrow("FileAPI webhook route path is required");
  });

  it("defaults endpoint registration path when omitted", () => {
    const endpoint = createFileApiWebhookEndpoint({
      secret: "shh",
      onEvent: () => {},
    });

    const app = createFakeApp();

    endpoint.registerRoute(app as any);

    expect(app.postCalls).toHaveLength(1);
    expect(app.postCalls[0]?.path).toBe(DEFAULT_FILEAPI_WEBHOOK_PATH);
  });

  it("requires a secret when creating an endpoint", () => {
    expect(() =>
      createFileApiWebhookEndpoint({
        secret: "",
        onEvent: () => {},
      }),
    ).toThrow("FileAPI webhook secret is required");
  });
});
