import { Hono, type Hono as HonoType } from "hono";
import { sessionMiddleware, CookieStore } from "hono-sessions";
import mongoose from "mongoose";

// Auth config controls
import {
  databaseConfig,
  setConfig,
  updateConfig,
} from "../../src/configs/auth";
import { createToken, verifyToken } from "../../src/utils/security/jwt";

import { connectToMongoDb } from "@repo/mongodb";
import { roleSeeder } from "@repo/seeders";

type AnyHono = HonoType<any, any, any>;

export function setTestEnv(): void {
  process.env.NODE_ENV = "test";

  // JWT (use HS256 to avoid JWK keypair complexity in tests)
  process.env.JWT_SECRET ||= "test-secret";

  // Mongo required envs (even if in-memory)
  process.env.DB_URL ||= "mongodb://ignored:27017/ignored";
  process.env.DB_URL_DEVELOPMENT ||= "mongodb://ignored:27017/ignored";
  process.env.DB_TIMEOUT ||= "5000";
  process.env.DB_POOL_SIZE ||= "5";
  process.env.DB_TEST_REPLSET_COUNT ||= "1";
  process.env.DB_TEST_INSTANCE_PORTS ||= "29070,29071,29072";

  process.env.SESSION_SECRET ||= "test-session-secret-key-must-be-at-least-32-chars-long";

  // Encryption keys for @repo/encryption (required if encryption plugin is used)
  process.env.USE_ENV_KEYS ||= "true";
  process.env.KEK1_ENV ||= "qs73cDraQaHmPb6GbAxQDpPDCsGCsrJK7c64Ch0FPIU=";
  process.env.KEK1_VERSION_ENV ||= "v1";
  process.env.KEK2_ENV ||= "sj5xkix3TMw50ZEFRQVc49QsLDRyUSKchHasxOk7xp8=";
  process.env.KEK2_VERSION_ENV ||= "v1";

  // Misc used by services
  process.env.TEST_OTP ||= "000000";
  process.env.FRONTEND_BASE_URL ||= "http://localhost";
  process.env.RPID ||= "localhost";
  process.env.RP_NAME ||= "Blueprint Test";
  process.env.LIVE_LINK ||= "http://localhost/";

  process.env.PRIVATE_JWK ||= JSON.stringify({
    kty: "OKP",
    crv: "Ed25519",
    d: "nWGxne_9WmSy7h2u_o0O5Qp8Yz4sWGa8DrXD5Kq2mZg",
    x: "Yk3lF5v0G0dX8dXK9N0iP8C0Hh5tX9O2ZpXG1s6o3Qc",
  });
  process.env.PUBLIC_JWK ||= JSON.stringify({
    kty: "OKP",
    crv: "Ed25519",
    x: "Yk3lF5v0G0dX8dXK9N0iP8C0Hh5tX9O2ZpXG1s6o3Qc",
  });

  // Ensure auth config uses HS256 for tests (avoid JWK keypair complexity)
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
  } else if (readyState === mongoose.ConnectionStates.connected) {
  } else {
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

export function createTestApp(): AnyHono {
  const app = new Hono();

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
  app: AnyHono,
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
  const res = await (app as any).request(req);
  if (options.cookieJar) options.cookieJar.captureFrom(res);
  return res;
}
