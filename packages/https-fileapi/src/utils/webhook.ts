import { lookup as dnsLookup } from "node:dns/promises";
import { isIP } from "node:net";
import { normalizeIpLiteral, isRestrictedIp } from "@repo/https-webhook";

const DEFAULT_DENY_PRIVATE = true;

const DISALLOWED_HOSTNAMES = new Set(["localhost", "127.0.0.1", "0.0.0.0"]);

export interface ResolverFn {
  (hostname: string): Promise<string[]>;
}

export interface WebhookSecurityOptions {
  allowedHosts?: string[];
  allowedIps?: string[];
  denyPrivateNetworks?: boolean;
  resolver?: ResolverFn;
  skipHostResolution?: boolean;
}

function defaultResolver(hostname: string): Promise<string[]> {
  return dnsLookup(hostname, { all: true }).then((entries) =>
    entries.map((entry) => entry.address),
  );
}

function hostnameMatches(host: string, pattern: string): boolean {
  if (pattern.startsWith("*")) {
    const suffix = pattern.slice(1);
    return host.endsWith(suffix) && host.length > suffix.length;
  }
  return host === pattern;
}

export class WebhookSecurityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WebhookSecurityError";
  }
}

export async function validateWebhookUrl(
  rawUrl: string,
  options: WebhookSecurityOptions = {},
): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch (error) {
    throw new WebhookSecurityError("webhookUrl must be a valid URL");
  }

  if (parsed.protocol !== "https:") {
    throw new WebhookSecurityError("webhookUrl must use https scheme");
  }

  if (parsed.username || parsed.password) {
    throw new WebhookSecurityError("webhookUrl must not include credentials");
  }

  const host = parsed.hostname.toLowerCase();
  const normalizedHost = normalizeIpLiteral(host);
  if (DISALLOWED_HOSTNAMES.has(host)) {
    throw new WebhookSecurityError("webhookUrl host is not allowed");
  }

  const allowedIps = (options.allowedIps ?? []).map((ip) =>
    normalizeIpLiteral(ip),
  );
  const denyPrivate = options.denyPrivateNetworks ?? DEFAULT_DENY_PRIVATE;

  const hostIpVersion = normalizedHost ? isIP(normalizedHost) : 0;
  if (hostIpVersion) {
    const normalizedHostIp = normalizedHost;
    if (!normalizedHostIp) {
      throw new WebhookSecurityError("webhookUrl IP address is invalid");
    }
    if (denyPrivate && isRestrictedIp(normalizedHostIp)) {
      throw new WebhookSecurityError("webhookUrl IP address is not allowed");
    }
    if (allowedIps.length > 0 && !allowedIps.includes(normalizedHostIp)) {
      throw new WebhookSecurityError(
        "webhookUrl IP address is not allowlisted",
      );
    }
    return parsed;
  }

  if (options.allowedHosts && options.allowedHosts.length > 0) {
    const matches = options.allowedHosts.some((pattern) =>
      hostnameMatches(host, pattern.toLowerCase()),
    );
    if (!matches) {
      throw new WebhookSecurityError("webhookUrl host is not allowlisted");
    }
  }

  if (options.skipHostResolution) {
    return parsed;
  }

  const resolver = options.resolver ?? defaultResolver;
  let addresses: string[];
  try {
    addresses = await resolver(host);
  } catch (error) {
    throw new WebhookSecurityError("Failed to resolve webhookUrl host");
  }

  if (addresses.length === 0) {
    throw new WebhookSecurityError("Failed to resolve webhookUrl host");
  }

  for (const address of addresses) {
    const ip = normalizeIpLiteral(address.trim());
    if (!ip) {
      continue;
    }
    if (denyPrivate && isRestrictedIp(ip)) {
      throw new WebhookSecurityError(
        "Resolved webhookUrl address is not allowed",
      );
    }
    if (allowedIps.length > 0 && !allowedIps.includes(ip)) {
      throw new WebhookSecurityError(
        "Resolved webhookUrl address is not allowlisted",
      );
    }
  }

  return parsed;
}
