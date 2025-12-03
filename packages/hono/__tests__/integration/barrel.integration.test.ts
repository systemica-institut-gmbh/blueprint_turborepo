import { describe, expect, it } from "bun:test";

import {
  type App,
  app,
  type ExtendedSession,
  type ServiceResponse,
} from "../../src";

/**
 * Integration: barrel export smoke test.
 * Verifies the app exposes core Hono methods and public types compile.
 */

describe("integration: barrel smoke", () => {
  it("exports app with core methods", () => {
    expect(typeof app.get).toBe("function");
    expect(typeof app.post).toBe("function");
    expect(typeof app.use).toBe("function");
    expect(typeof app.fetch).toBe("function");
  });

  it("exports types", () => {
    const _appType: App = app;
    const _sr: ServiceResponse = { status: 200 };
    const _es: ExtendedSession = {
      email: "",
      firstFactorAttempts: 0,
      secondFactorAttempts: 0,
      authFlow: "",
      authMethods: { current: "", methods: [] },
      secrets: {},
    };
    expect(_appType).toBeDefined();
    expect(_sr.status).toBe(200);
    expect(_es).toBeDefined();
  });
});
