import { getConnInfo } from "@hono/node-server/conninfo";
import { rateLimiter as RateLimiter } from "hono-rate-limiter";

// Default rate limits
const DEFAULT_RATE_LIMIT_MINUTE = "10"; // number of minutes
const DEFAULT_RATE_LIMIT_MAX_REQ = "800"; // number of request

// Parse environment variables with fallback values
const rateLimitMinute = +(
  process.env.RATE_LIMIT_MINUTE || DEFAULT_RATE_LIMIT_MINUTE
);
const rateLimitMaxReq = +(
  process.env.RATE_LIMIT_MAX_REQ || DEFAULT_RATE_LIMIT_MAX_REQ
);

export const rateLimiter = RateLimiter({
  windowMs: rateLimitMinute * 60 * 1000, // 15 minutes
  limit: rateLimitMaxReq, // limit each IP to 100 requests per windowMs
  keyGenerator: (c) =>
    c.req.header("x-forwarded-for") || getConnInfo(c).remote?.address!,
  handler: (c) => {
    c.header("Retry-After", Math.ceil(rateLimitMinute * 60).toString());
    return c.json(
      { message: "Too many requests, please try again later." },
      429
    );
  },
  standardHeaders: true,
});

// export const rateLimiter = async (c: Context, next: Next) => {
//   const windowMs = rateLimitMinute * 60 * 1000;
//   const limit = rateLimitMaxReq;

//   const ip =
//     c.req.header("x-forwarded-for") ||
//     getConnInfo(c).remote?.address ||
//     "unknown";

//   // Use a fixed window bucket key (window id changes every windowMs)
//   const windowId = Math.floor(Date.now() / windowMs);
//   const key = `rate:${ip}:${windowId}`;

//   // Increment the count and set expiry on first increment
//   const current = await redis.incr(key);
//   if (current === 1) {
//     await redis.pexpire(key, windowMs);
//   }

//   // Time left in current window
//   const ttlMs = await redis.pttl(key);

//   // Set rate limit headers (non-standard plus Retry-After on exceed)
//   c.header("X-RateLimit-Limit", String(limit));
//   c.header("X-RateLimit-Remaining", String(Math.max(0, limit - current)));
//   if (ttlMs > 0) {
//     c.header("X-RateLimit-Reset", String(Math.ceil(ttlMs / 1000)));
//   }

//   if (current > limit) {
//     const retryAfterSec =
//       ttlMs > 0 ? Math.ceil(ttlMs / 1000) : Math.ceil(windowMs / 1000);
//     c.header("Retry-After", String(retryAfterSec));
//     return c.json(
//       { message: "Too many requests, please try again later." },
//       429
//     );
//   }

//   await next();
// };
