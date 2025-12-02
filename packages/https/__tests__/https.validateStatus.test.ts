import { describe, expect, it } from "bun:test";

import { createHttps } from "../src";

describe("validateStatus customization", () => {
  it("treats 304 as success when validateStatus allows it", async () => {
    const server = Bun.serve({
      port: 0,
      fetch() {
        return new Response(null, { status: 304 });
      },
    });
    const baseURL = `http://localhost:${server.port}`;
    const http = createHttps({ baseURL, validateStatus: (s) => s === 304 });
    const res = await http.get("/not-modified");
    expect(res.status).toBe(304);
    expect(res.data).toBe("");
    server.stop(true);
  });
});
