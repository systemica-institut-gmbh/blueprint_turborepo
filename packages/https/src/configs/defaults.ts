import type { Retry } from "../interfaces/https";

export const defaultRetry: Retry = {
  retries: 3,
  baseDelayMs: 200,
  retryOnHTTP: [429, 500, 502, 503, 504],
};

export const defaultValidateStatus = (s: number): boolean =>
  s >= 200 && s <= 299;
