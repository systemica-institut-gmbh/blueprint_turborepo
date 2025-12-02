"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
var hono_1 = require("hono");
var auth_1 = require("@repo/auth");
var cookies_1 = require("@repo/cookies");
// import { registerProductsRoutes } from "@repo/products/routes";
// import { registerContactRoutes } from "@repo/contact-form/routes";
// import { registerUsersRoutes } from "@repo/users";
// import { registerClientsRoutes } from "@repo/clients";
var tasks_1 = require("@repo/tasks");
var app = new hono_1.Hono();
(0, cookies_1.registerCookieRoutes)(app.basePath("/cookies"));
(0, auth_1.registerAuthRoutes)(app.basePath("/auth"));
// registerProductsRoutes(app.basePath("/products"));
// registerContactRoutes(app.basePath("/contacts"));
// registerUsersRoutes(app.basePath("/users"));
// registerClientsRoutes(app.basePath("/clients"));
(0, tasks_1.setupBullBoardMonitoring)(app, {
    queueNames: ["main"],
});
exports.default = app;
