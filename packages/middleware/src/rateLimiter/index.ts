import { getConnInfo } from "hono/bun";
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
    c.req.header("x-forwarded-for") ||
    getConnInfo(c).remote?.address ||
    "unknown",
  handler: (c) => {
    c.header("Retry-After", Math.ceil(rateLimitMinute * 60).toString());
    return c.json(
      { message: "Too many requests, please try again later." },
      429,
    );
  },
  standardHeaders: true,
});
