import { describe, expect, it } from "bun:test";

import { createHttps } from "../src";

describe("streaming", () => {
  it("returns raw Response for raw=true", async () => {
    const server = Bun.serve({
      port: 0,
      fetch() {
        const stream = new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode("hello"));
            setTimeout(() => {
              controller.enqueue(new TextEncoder().encode(" world"));
              controller.close();
            }, 10);
          },
        });
        return new Response(stream, {
          headers: { "content-type": "text/plain" },
        });
      },
    });
    const baseURL = `http://localhost:${server.port}`;
    const http = createHttps({ baseURL });
    const res = await http.request({
      url: "/stream",
      method: "GET",
      raw: true,
    });
    expect(res.body).toBeTruthy();
    const reader = res.body!.getReader();
    const chunks: Uint8Array[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) chunks.push(value);
    }
    let total = 0;
    for (const c of chunks) total += c.byteLength;
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }
    const text = new TextDecoder().decode(merged);
    expect(text).toBe("hello world");
    server.stop(true);
  });
});
