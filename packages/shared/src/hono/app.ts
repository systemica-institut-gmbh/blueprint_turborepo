import { Hono } from "hono";
import type { JwtVariables } from "hono/jwt";

const app = new Hono<{
  Variables: JwtVariables & {
    // TODO: Replace any with DecodedUser
    user: any;
  };
}>();

export default app;
