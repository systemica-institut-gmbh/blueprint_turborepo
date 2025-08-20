import { registerAuthRoutes } from "@repo/auth/routes/auth";
import { registerCookieRoutes } from "@repo/cookie/routes/cookie";
import { registerProductsRoutes } from "@repo/products/routes/products";
import { Hono } from "hono";
import type { JwtVariables } from "hono/jwt";
import type { Session } from "hono-sessions";
import type { DecodedUser } from "@repo/users/interfaces/decoded";
import type { ExtendedSession } from "@repo/shared/interfaces/http/session";

const app = new Hono<{
  Variables: JwtVariables & {
    user: DecodedUser;
    session: Session<ExtendedSession>;
  };
}>();

registerAuthRoutes(app.basePath("/auth"));
registerCookieRoutes(app.basePath("/cookie"));
registerProductsRoutes(app.basePath("/products"));

export default app;
