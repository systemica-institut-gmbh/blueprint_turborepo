import { beforeAll, afterAll, describe, it, expect, mock } from "bun:test";
import { registerAuthRoutes } from "../../src/routes/auth";
import {
  CookieJar,
  call,
  createTestApp,
  dropDatabase,
  forceHs256AuthConfig,
  initDatabase,
  setTestEnv,
} from "../utils/testUtils";

// Mock google client and endpoints
const mockClient = {
  getToken: mock(async (_code: string) => ({
    tokens: { id_token: "id", access_token: "access" },
  })),
  verifyIdToken: mock(async () => ({ getPayload: () => ({}) })),
  setCredentials: mock((_t: any) => {}),
  request: mock(async () => ({
    data: {
      names: [{ givenName: "G", familyName: "User" }],
      emailAddresses: [{ value: "guser@example.com" }],
      birthdays: [{ date: { year: 1990, month: 1, day: 1 } }],
    },
  })),
  generateAuthUrl: mock(
    () => "https://accounts.google.com/o/oauth2/auth?mock=1",
  ),
};

mock.module("google-auth-library", () => ({
  OAuth2Client: class {
    getToken = mockClient.getToken;
    verifyIdToken = mockClient.verifyIdToken as any;
    setCredentials = mockClient.setCredentials as any;
    request = mockClient.request as any;
    generateAuthUrl = mockClient.generateAuthUrl as any;
    constructor() {}
  },
}));

describe("Auth Google routes", () => {
  beforeAll(async () => {
    setTestEnv();
    forceHs256AuthConfig();
    // provide envs required
    process.env.GOOGLE_CLIENT_ID = "test-google-client-id";
    process.env.GOOGLE_CLIENT_SECRET = "test-google-client-secret";
    process.env.GOOGLE_REDIRECT_URI = "http://localhost/google-redirect";
    await initDatabase();
  });

  afterAll(async () => {
    await dropDatabase();
  });

  it("/google/redirect returns url", async () => {
    const app = createTestApp();
    registerAuthRoutes(app as any);

    const res = await call(app as any, "GET", "/google/redirect");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body?.url).toContain("accounts.google.com");
  });

  it("/google handles code and returns nextStep or login", async () => {
    const app = createTestApp();
    registerAuthRoutes(app as any);
    const jar = new CookieJar();

    const res = await call(app as any, "POST", "/google", {
      json: { googleCode: "mock-code" },
      cookieJar: jar,
    });
    expect(res.status).toBe(200);
  });
});
