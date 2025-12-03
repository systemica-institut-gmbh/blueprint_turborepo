import { describe, expect, it } from "bun:test";

import { createHttps } from "../src";

describe("payload serialization", () => {
  it("stringifies JSON array payloads", async () => {
    let body: string | null = null;
    const server = Bun.serve({
      port: 0,
      async fetch(req) {
        body = await req.text();
        return Response.json({ ok: true });
      },
    });
    const baseURL = `http://localhost:${server.port}`;
    const http = createHttps({ baseURL });
    const res = await http.post("/array", [1, 2, { a: true }]);
    expect(res.status).toBe(200);
    expect(body).not.toBeNull();
    expect(body!).toBe('[1,2,{"a":true}]');
    server.stop(true);
  });
});
