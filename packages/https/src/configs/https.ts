import type { Retry } from "../interfaces/https";

export const defaultRetry: Retry = {
  retries: 3,
  baseDelayMs: 200,
  retryOnHTTP: [429, 500, 502, 503, 504],
  jitterRatio: 0.2,
  allowRetryMethods: ["PUT", "POST", "GET", "HEAD", "OPTIONS", "DELETE"],
  retryAfterCapMs: 30_000,
};

export const defaultValidateStatus = (s: number): boolean =>
  s >= 200 && s <= 299;
