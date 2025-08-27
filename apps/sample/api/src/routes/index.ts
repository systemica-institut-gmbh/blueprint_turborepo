import { Hono } from "hono";
import type { JwtVariables } from "hono/jwt";
import type { Session } from "hono-sessions";
import type { DecodedUser } from "@repo/users/interfaces/decoded";
import type { ExtendedSession } from "@repo/shared/interfaces/http/session";

import { registerAuthRoutes } from "@repo/auth/routes/auth";
import { registerCookieRoutes } from "@repo/cookies/routes/cookie";
import { registerProductsRoutes } from "@repo/products/routes/products";
import { registerContactRoutes } from "@repo/contact-form/routes/contact";
import { registerUsersRoutes } from "@repo/users/routes/users";
import { registerClientsRoutes } from "@repo/clients/routes/clients";

const app = new Hono<{
  Variables: JwtVariables & {
    user: DecodedUser;
    session: Session<ExtendedSession>;
  };
}>();

registerAuthRoutes(app.basePath("/auth"));
registerCookieRoutes(app.basePath("/cookies"));
registerProductsRoutes(app.basePath("/products"));
registerContactRoutes(app.basePath("/contacts"));
registerUsersRoutes(app.basePath("/users"));
registerClientsRoutes(app.basePath("/clients"));

export default app;
