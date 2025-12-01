import path from "path";
import { fileURLToPath } from "url";
import { Hono } from "hono";
import type { JwtVariables } from "hono/jwt";
import { sessionMiddleware, CookieStore } from "hono-sessions";
import type { Session } from "hono-sessions";
import mongoose from "mongoose";

// Auth config controls
import {
  databaseConfig,
  updateConfig,
} from "../src/configs/auth";
import { createToken, verifyToken } from "../src/utils/security/jwt";

import { connectToMongoDb } from "@repo/mongodb";
import { roleSeeder } from "@repo/seeders";
import { loadConfig } from "@repo/utils";
import type { DecodedUser } from "@repo/users";
import type { ExtendedSession } from "@repo/hono";

type TestApp = Hono<{
  Variables: JwtVariables & {
    user: DecodedUser;
    session: Session<ExtendedSession>;
  };
}>;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AUTH_TESTS_DIR = path.resolve(__dirname);

let envLoaded = false;

export function setEnv(): void {
  if (envLoaded) return;
  loadConfig(AUTH_TESTS_DIR);
  envLoaded = true;
}

export function setTestEnv(): void {
  process.env.NODE_ENV = "test";
  setEnv();
  forceHs256AuthConfig();
}

// Ensure auth config uses HS256 for tests
export function forceHs256AuthConfig(): void {
  updateConfig("default", {
    algorithm: "HS256",
    createToken,
    verifyToken,
    accessTokenExpiresIn: databaseConfig.default.accessTokenExpiresIn,
    refreshTokenExpiresIn: databaseConfig.default.refreshTokenExpiresIn,
  });
}

export async function initDatabase(): Promise<void> {
  const readyState = mongoose.connection.readyState;
  if (readyState === mongoose.ConnectionStates.disconnected) {
    await connectToMongoDb();
  } else if (
    readyState === mongoose.ConnectionStates.connecting ||
    readyState === mongoose.ConnectionStates.disconnecting
  ) {
    // Wait for connection state to stabilize
    await new Promise(resolve => setTimeout(resolve, 100));
    if (mongoose.connection.readyState === mongoose.ConnectionStates.disconnected) {
      await connectToMongoDb();
    }
  }
  await roleSeeder();
}

export async function dropDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
  }
}

export function createTestApp(): TestApp {
  const app = new Hono<{
    Variables: JwtVariables & {
      user: DecodedUser;
      session: Session<ExtendedSession>;
    };
  }>();

  app.use(
    "*",
    sessionMiddleware({
      store: new CookieStore(),
      encryptionKey: process.env.SESSION_SECRET as string,
    }),
  );

  return app;
}

export type FetchLike = (
  input: RequestInfo,
  init?: RequestInit,
) => Promise<Response>;

export class CookieJar {
  private jar: Map<string, string> = new Map();

  public apply(headers: Headers): void {
    const cookieHeader = Array.from(this.jar.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join("; ");
    if (cookieHeader) headers.set("Cookie", cookieHeader);
  }

  public captureFrom(response: Response): void {
    const setCookie = response.headers.getSetCookie?.() as string[] | undefined;
    const headerValues =
      setCookie ||
      (response.headers.get("set-cookie")
        ? [response.headers.get("set-cookie") as string]
        : []);
    for (const cookieStr of headerValues) {
      if (!cookieStr) continue;
      const [nameValue] = cookieStr.split(";");
      const [name, value] = nameValue.split("=");
      if (name && value !== undefined) this.jar.set(name.trim(), value.trim());
    }
  }
}

export async function call(
  app: TestApp,
  method: string,
  path: string,
  options: {
    json?: unknown;
    headers?: Record<string, string>;
    cookieJar?: CookieJar;
  } = {},
): Promise<Response> {
  const headers = new Headers(options.headers);
  if (options.json !== undefined)
    headers.set("content-type", "application/json");
  if (options.cookieJar) options.cookieJar.apply(headers);

  const url = path.startsWith("http") ? path : `http://localhost${path}`;
  const req = new Request(url, {
    method: method.toUpperCase(),
    headers,
    body: options.json !== undefined ? JSON.stringify(options.json) : undefined,
  });
  const res = await app.request(req);
  if (options.cookieJar) options.cookieJar.captureFrom(res);
  return res;
}
