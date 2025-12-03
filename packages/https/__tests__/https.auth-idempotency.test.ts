import { describe, expect, it } from "bun:test";

import { createHttps } from "../src";

describe("auth and idempotency", () => {
  it("sets Authorization and Idempotency-Key headers", async () => {
    let seenAuth: string | null = null;
    let seenIdemp: string | null = null;
    const server = Bun.serve({
      port: 0,
      async fetch(req) {
        seenAuth = req.headers.get("authorization");
        seenIdemp = req.headers.get("Idempotency-Key");
        const body = await req.text();
        return Response.json({ ok: true, body });
      },
    });
    const baseURL = `http://localhost:${server.port}`;
    const http = createHttps({
      baseURL,
      auth: { type: "bearer", token: "tkn" },
      idempotency: { header: "Idempotency-Key", makeKey: () => "fixed" },
    });
    const res = await http.post("/jobs", { payload: 1 });
    expect(res.status).toBe(200);
    expect(seenAuth).not.toBeNull();
    expect(seenAuth!).toBe("Bearer tkn");
    expect(seenIdemp).not.toBeNull();
    expect(seenIdemp!).toBe("fixed");
    server.stop(true);
  });
});
