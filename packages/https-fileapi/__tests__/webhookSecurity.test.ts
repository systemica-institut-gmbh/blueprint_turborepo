import { describe, it, expect } from "bun:test";
import { validateWebhookUrl, WebhookSecurityError } from "../src/utils/webhook";

const DEFAULT_OPTIONS = { denyPrivateNetworks: true } as const;

describe("validateWebhookUrl", () => {
  it("rejects IPv6 loopback addresses when private networks denied", async () => {
    await expect(
      validateWebhookUrl("https://[::1]/callback", DEFAULT_OPTIONS),
    ).rejects.toThrow(WebhookSecurityError);
  });

  it("rejects IPv6 link-local addresses", async () => {
    await expect(
      validateWebhookUrl("https://[fe80::1]/hook", DEFAULT_OPTIONS),
    ).rejects.toThrow(WebhookSecurityError);
  });

  it("rejects IPv6 unique local addresses", async () => {
    await expect(
      validateWebhookUrl("https://[fd00::1234]/hook", DEFAULT_OPTIONS),
    ).rejects.toThrow(WebhookSecurityError);
  });

  it("rejects IPv6 literal when resolution is skipped", async () => {
    await expect(
      validateWebhookUrl("https://[fd00::1]/hook", {
        denyPrivateNetworks: true,
        skipHostResolution: true,
      }),
    ).rejects.toThrow(WebhookSecurityError);
  });

  it("allows IPv6 addresses when allowlisted", async () => {
    const result = await validateWebhookUrl("https://[2001:db8::5]/hook", {
      denyPrivateNetworks: true,
      allowedIps: ["[2001:db8::5]"],
    });
    expect(result.hostname).toBe("[2001:db8::5]");
  });
});
