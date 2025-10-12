import { loadConfig } from "@repo/utils";

loadConfig(__dirname, "../.."); // Load the shared .env
loadConfig(__dirname, ".."); // Load api/.env last
console.log(process.env.NODE_ENV);

import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import { MongooseError } from "mongoose";
import { ZodError } from "zod";
import { openAPISpecs } from "hono-openapi";
import { Scalar } from "@scalar/hono-api-reference";
import { sessionMiddleware } from "hono-sessions";
import { Hono } from "hono";
import { logger } from "hono/logger";
import { secureHeaders } from "hono/secure-headers";
import "./configs/email";

// @ts-ignore (TODO: fix this)
import { RedisStoreAdapter } from "hono-sessions-redis";
import { rateLimiter } from "@repo/middleware/rateLimiter";
import { connectToMongoDB } from "@repo/configs/mongodb";
import { initBullMQ } from "../../../../packages/configs/src/bullMQ";
import { initRedisClient } from "../../../../packages/configs/src/redis";
import routes from "./routes";
import { seedInitialDataProcessor } from "@repo/seeders/processors";
import { exportSampleLetter } from "./scripts/exportSampleLetter";

const app = new Hono();

// Initialize Redis client for sessions
const redisClient = initRedisClient();

const store = new RedisStoreAdapter({
  prefix: "AppPrefix:",
  ttl: 3600, // seconds
  client: redisClient,
});

app.use(logger());

app.use(secureHeaders());

app.use(
  "*",
  sessionMiddleware({
    store,
    encryptionKey: process.env.SESSION_SECRET, // Required for CookieStore, recommended for others.
    // You can also supply a function instead of a plain string
    // encryptionKey: () => 'function_that_returns_a_long_string'
    expireAfterSeconds: 900, // Expire session after 15 minutes of inactivity
    autoExtendExpiration: true, // Extend the session expiration time automatically. Defaults to true
    cookieOptions: {
      sameSite: "Lax", // Recommended for basic CSRF protection in modern browsers
      path: "/", // Required for this library to work properly
      httpOnly: true, // Recommended to avoid XSS attacks
      secure: process.env.NODE_ENV === "production",
    },
  }),
);

app.onError((error, c) => {
  if (error instanceof HTTPException) {
    return c.json({ message: error.message }, error.status);
  } else if (error instanceof MongooseError) {
    return c.json({ message: error.message, error }, 400);
  } else if (error instanceof ZodError) {
    return c.json({ message: error.message, error }, 400);
  } else {
    return c.json(
      { message: error?.message || "Internal server error", error },
      500,
    );
  }
});

const allowUrls = process.env.ALLOW_ORIGINS || "[]";
const allowedOrigins: string[] = JSON.parse(allowUrls);

app.use("/api/*", rateLimiter);

app.use(
  "/api/*",
  cors({
    origin: allowedOrigins,
    allowHeaders: ["Content-Type", "Authorization", "x-access-token"],
    exposeHeaders: ["x-access-token"],
    credentials: true,
  }),
);

const init = async () => {
  const bull = initBullMQ();

  // fetching all queues
  await bull.fetchQueuesFromRedis();

  // Connect to the database
  await connectToMongoDB();

  // Seed initial data
  await seedInitialDataProcessor();

  // Generate a sample PDF once on startup
  try {
    const pdfPath = await exportSampleLetter();
    console.log(`[pdf] Sample letter exported to: ${pdfPath}`);
  } catch (err) {
    console.warn(`[pdf] Sample letter export failed:`, err);
  }

  app.get("/", (c) => {
    return c.json({ message: "Hello World" });
  });

  app.route("/api", routes);

  app.get("/health", (c) => {
    return c.json({ message: "OK" });
  });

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
            url: "http://localhost:4000",
            description: "Local server",
          },
        ],
      },
    }),
  );
  app.get(
    "/docs",
    Scalar({
      theme: "purple",
      url: "/openapi",
    }),
  );
};

init();

export { app };

export default {
  port: 4000,
  fetch: app.fetch,
};
