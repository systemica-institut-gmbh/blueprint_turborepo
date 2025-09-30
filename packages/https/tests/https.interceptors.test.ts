import { describe, it, expect } from "bun:test";
import { createHttps, isHttpsError } from "../src";

describe("interceptors", () => {
  it("request and response interceptors modify data", async () => {
    const server = Bun.serve({
      port: 0,
      fetch(req) {
        const trace = req.headers.get("x-trace");
        return Response.json({ trace });
      },
    });
    const baseURL = `http://localhost:${server.port}`;
    const http = createHttps({ baseURL });
    http.interceptors.request.use((cfg) => {
      return { ...cfg, headers: { ...(cfg.headers ?? {}), "x-trace": "abc" } };
    });
    http.interceptors.response.use((res) => {
      return { ...res, data: { ...res.data, added: true } } as any;
    });
    const res = await http.get("/ping");
    expect(res.data.trace).toBe("abc");
    expect(res.data.added).toBe(true);
    server.stop(true);
  });

  it("error interceptor catches 401 path", async () => {
    const server = Bun.serve({
      port: 0,
      fetch() {
        return new Response("nope", { status: 401 });
      },
    });
    const baseURL = `http://localhost:${server.port}`;
    const http = createHttps({
      baseURL,
      retry: { retries: 0, baseDelayMs: 1 },
    });
    let handled = false;
    http.interceptors.response.use(
      (res) => res,
      (err) => {
        if (isHttpsError(err) && err.status === 401) handled = true;
        return Promise.reject(err);
      },
    );
    let caught: unknown;
    try {
      await http.get("/protected");
    } catch (e) {
      caught = e;
    }
    expect(handled).toBe(true);
    expect(isHttpsError(caught)).toBe(true);
    server.stop(true);
  });
});
