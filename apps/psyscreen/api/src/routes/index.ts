import { Hono } from "hono";
import type { JwtVariables } from "hono/jwt";
import type { Session } from "hono-sessions";
import type { DecodedUser } from "@repo/users/interfaces/decoded";
import type { ExtendedSession } from "@repo/shared/interfaces/http/session";

import { registerAuthRoutes } from "@repo/auth/routes";
import { registerCookieRoutes } from "@repo/cookies/routes";
// import { registerProductsRoutes } from "@repo/products/routes";
import { registerContactRoutes } from "@repo/contact-form/routes";
import { registerUsersRoutes } from "@repo/users/routes/users";
import { registerClientsRoutes } from "@repo/clients/routes";
import { registerSurveysRoutes } from "@repo/surveys/routes";

const app = new Hono<{
  Variables: JwtVariables & {
    user: DecodedUser;
    session: Session<ExtendedSession>;
  };
}>();

registerAuthRoutes(app.basePath("/auth"));
registerCookieRoutes(app.basePath("/cookies"));
// registerProductsRoutes(app.basePath("/products"));
registerContactRoutes(app.basePath("/contacts"));
registerUsersRoutes(app.basePath("/users"));
registerClientsRoutes(app.basePath("/clients"));
registerSurveysRoutes(app.basePath("/surveys"));

export default app;
