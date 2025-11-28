import { Hono } from "hono";
import type { JwtVariables } from "hono/jwt";
import type { Session } from "hono-sessions";
import type { DecodedUser } from "@repo/users";
import type { ExtendedSession } from "@repo/hono";

import { registerAuthRoutes } from "@repo/auth";
import { registerCookieRoutes } from "@repo/cookies";
// import { registerProductsRoutes } from "@repo/products/routes";
// import { registerContactRoutes } from "@repo/contact-form/routes";
// import { registerUsersRoutes } from "@repo/users";
// import { registerClientsRoutes } from "@repo/clients";
import { setupBullBoardMonitoring } from "@repo/tasks";

const app = new Hono<{
  Variables: JwtVariables & {
    user: DecodedUser;
    session: Session<ExtendedSession>;
  };
}>();

registerCookieRoutes(app.basePath("/cookies"));
registerAuthRoutes(app.basePath("/auth"));
// registerProductsRoutes(app.basePath("/products"));
// registerContactRoutes(app.basePath("/contacts"));
// registerUsersRoutes(app.basePath("/users"));
// registerClientsRoutes(app.basePath("/clients"));

setupBullBoardMonitoring(app, {
  queueNames: ["io", "cpu"],
});

export default app;
