import { describe, expect, it } from "bun:test";

import {
  isIpAllowed,
  isRestrictedIp,
  normalizeIpLiteral,
} from "../src/utils/ip";

describe("ip utils", () => {
  it("normalizes bracketed IPv6 literals with ports", () => {
    expect(normalizeIpLiteral("[2001:db8::FD01]:443")).toBe("2001:db8::fd01");
  });

  it("strips IPv4-mapped IPv6 prefixes", () => {
    expect(normalizeIpLiteral("::ffff:203.0.113.10")).toBe("203.0.113.10");
  });

  it("treats global IPv6 addresses containing fd as public", () => {
    expect(isRestrictedIp("2001:db8::fd01")).toBe(false);
  });

  it("flags unique-local IPv6 addresses", () => {
    expect(isRestrictedIp("fd00::1")).toBe(true);
  });

  it("allows public IPs when allowlist is empty", () => {
    expect(isIpAllowed("203.0.113.10", [])).toBe(true);
  });

  it("allows only addresses present in the allowlist", () => {
    expect(isIpAllowed("203.0.113.10", ["203.0.113.10"])).toBe(true);
    expect(isIpAllowed("198.51.100.1", ["203.0.113.10"])).toBe(false);
  });
});
