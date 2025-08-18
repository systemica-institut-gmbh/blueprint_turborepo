import { loadConfig } from "@repo/shared/utils/env/loadConfig";
loadConfig(__dirname); // Load backend/.env last
loadConfig(__dirname, "../../../../packages", "shared"); // Load shared/.env second

import { serve } from "@hono/node-server";
import { cors } from "hono/cors";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { MongooseError } from "mongoose";
import { ZodError } from "zod";
import { openAPISpecs } from "hono-openapi";
import { Scalar } from "@scalar/hono-api-reference";
import { sessionMiddleware, CookieStore, Session } from "hono-sessions";
import routes from "./routes";

const app = new Hono();

const store = new CookieStore();

app.use(
  "*",
  sessionMiddleware({
    store,
    encryptionKey: "password_at_least_32_characters_long", // Required for CookieStore, recommended for others.
    // You can also supply a function instead of a plain string
    // encryptionKey: () => 'function_that_returns_a_long_string'
    expireAfterSeconds: 900, // Expire session after 15 minutes of inactivity
    autoExtendExpiration: true, // Extend the session expiration time automatically. Defaults to true
    cookieOptions: {
      sameSite: "Lax", // Recommended for basic CSRF protection in modern browsers
      path: "/", // Required for this library to work properly
      httpOnly: true, // Recommended to avoid XSS attacks
    },
  })
);

app.onError((error, c) => {
  console.log(error);
  if (error instanceof HTTPException) {
    return c.json({ message: error.message }, error.status);
  } else if (error instanceof MongooseError) {
    return c.json({ message: error.message, error }, 400);
  } else if (error instanceof ZodError) {
    return c.json({ message: error.message, error }, 400);
  } else {
    return c.json(
      { message: error?.message || "Internal server error", error },
      500
    );
  }
});

const allowUrls = process.env.ALLOW_ORIGINS || "[]";
const allowedOrigins: string[] = JSON.parse(allowUrls);
app.use(
  "/api/*",
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.get("/", (c) => {
  return c.json({ message: "Hello World" });
});

app.route("/api", routes);

app.get(
  "/openapi",
  openAPISpecs(app, {
    documentation: {
      info: {
        title: "Hono",
        version: "1.0.0",
        description: "API for the application",
      },
      servers: [
        {
          url: "http://localhost:9000",
          description: "Local server",
        },
      ],
    },
  })
);
app.get(
  "/docs",
  Scalar({
    theme: "purple",
    url: "/openapi",
  })
);

serve(
  {
    fetch: app.fetch,
    port: 4000,
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
  }
);
