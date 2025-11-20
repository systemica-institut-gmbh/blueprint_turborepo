import { loadConfig } from "@repo/utils";

loadConfig(__dirname, "../.."); // Load the shared .env
loadConfig(__dirname, ".."); // Load api/.env last

import {
  databaseConfig,
  updateConfig,
  setConfig,
  createToken,
  verifyToken,
} from "@repo/auth";
import { setConfig as setCookieConfig } from "@repo/cookies";
import type { SignatureAlgorithm } from "hono/utils/jwt/jwa";

const JWT_ALG: SignatureAlgorithm =
  (process.env.JWT_ALG as SignatureAlgorithm) ||
  (process.env.PRIVATE_JWK && process.env.PUBLIC_JWK ? "EdDSA" : "HS256");

updateConfig("default", {
  ...databaseConfig.default,
  algorithm: JWT_ALG,
  createToken,
  verifyToken,
});
setConfig("default");

// Initialize cookie config
setCookieConfig("default");

import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import { MongooseError } from "mongoose";
import { ZodError } from "zod";
import { openAPIRouteHandler } from "@repo/hono";

import { Scalar } from "@scalar/hono-api-reference";
import { sessionMiddleware } from "hono-sessions";
import type { MiddlewareHandler } from "hono";
import { Hono } from "hono";
import { logger } from "hono/logger";
import { secureHeaders } from "hono/secure-headers";

// @ts-expect-error (TODO: fix this)
import { RedisStoreAdapter } from "hono-sessions-redis";
import { rateLimiter } from "@repo/middleware/rateLimiter";
// import { connectToMongoDb } from "@repo/mongodb";
import { connectToRedis } from "@repo/redis";
import routes from "./routes";
// import { seedInitialDataProcessor } from "@repo/seeders";
// import { exportSampleLetter } from "./scrxportSampleLetter";

const app = new Hono();

// Initialize Redis client for se
const redisClient = connectToRedis();

const store = new RedisStoreAdapter({
  prefix: "AppPrefix:",
  ttl: 3600, // seconds
  client: redisClient,
});

app.use(logger());

app.use(secureHeaders());

app.use(
  "/api/*",
  sessionMiddleware({
    store,
    encryptionKey: process.env.SESSION_SECRET as string,
    expireAfterSeconds: 900,
    autoExtendExpiration: true,
    cookieOptions: {
      sameSite: "Lax",
      path: "/",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    },
  }) as unknown as MiddlewareHandler,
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
  // Connect to the database
  // await connectToMongoDb();

  // Seed initial data
  // await seedInitialDataProcessor();

  // // Generate a sample PDF once on startup
  // try {
  //   const pdfPath = await exportSampleLetter();
  //   console.log(`[pdf] Sample letter exported to: ${pdfPath}`);
  // } catch (err) {
  //   console.warn(`[pdf] Sample letter export failed:`, err);
  // }

  app.get("/", (c) => {
    return c.json({ message: "Hello World" });
  });

  app.route("/api", routes);

  app.get("/health", (c) => {
    return c.json({ message: "OK" });
  });

  app.get(
    "/openapi",
    openAPIRouteHandler(app, {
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
      includeEmptyPaths: true,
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

await init();

// Track if shutdown is in progress to avoid multiple shutdown attempts
let isShuttingDown = false;

// Graceful shutdown handler
const shutdown = async (signal: string) => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  console.log(`\n${signal} received, shutting down gracefully...`);

  try {
    // Close Redis connection
    if (redisClient && redisClient.status !== "end") {
      await redisClient.quit();
      console.log("Redis connection closed");
    }

    // Close MongoDB connection if needed
    // await mongoose.connection.close();
    // console.log("MongoDB connection closed");

    console.log("Shutdown complete");
    process.exit(0);
  } catch (error) {
    // Ignore "Connection is closed" errors as they're expected during shutdown
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (errorMessage.includes("Connection is closed")) {
      console.log("Shutdown complete");
      process.exit(0);
    } else {
      console.error("Error during shutdown:", error);
      process.exit(1);
    }
  }
};

// Register signal handlers
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

// Handle uncaught errors
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  shutdown("uncaughtException");
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
  shutdown("unhandledRejection");
});

export { app };

export default {
  port: 4000,
  fetch: app.fetch,
};
