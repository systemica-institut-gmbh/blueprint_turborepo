import { Hono } from "hono";
import type { JwtVariables } from "hono/jwt";
import type { Session } from "hono-sessions";

import type { DecodedUser } from "@repo/users/interfaces";
import type { ExtendedSession } from "@repo/shared/interfaces/http/session";

const app = new Hono<{
  Variables: JwtVariables & {
    user: DecodedUser;
    session: Session<ExtendedSession>;
  };
}>();

export type App = typeof app;
export default app;
