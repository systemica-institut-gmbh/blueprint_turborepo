/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it } from "bun:test";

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
    const res = await http.get<{ trace: string; added: boolean }>("/ping");
    expect(res.data.trace).toBe("abc");
    expect(res.data.added).toBe(true);
    server.stop(true);
  });

  it("preserves helper methods when response interceptor returns clone", async () => {
    const server = Bun.serve({
      port: 0,
      fetch() {
        return Response.json({ ok: true });
      },
    });
    const baseURL = `http://localhost:${server.port}`;
    const http = createHttps({ baseURL });
    http.interceptors.response.use((res) => {
      return { ...res, data: { ...res.data } } as any;
    });
    const res = await http.get("/helpers");
    const enhanced = res as any;
    expect(enhanced.ok).toBe(true);
    expect(await enhanced.jsonSafe()).toEqual({ ok: true });
    expect(await enhanced.textSafe()).toBe(JSON.stringify({ ok: true }));
    expect(() => enhanced.assertOk()).not.toThrow();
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

  it("uses interceptor-updated method when evaluating retries", async () => {
    let calls = 0;
    const methods: string[] = [];
    const server = Bun.serve({
      port: 0,
      fetch(req) {
        calls++;
        methods.push(req.method);
        if (calls === 1) {
          return new Response("retry", { status: 500 });
        }
        return Response.json({ ok: true, calls });
      },
    });
    const baseURL = `http://localhost:${server.port}`;
    const http = createHttps({
      baseURL,
      retry: { retries: 1, baseDelayMs: 1, jitterRatio: 0 },
    });
    http.interceptors.request.use((cfg) => ({ ...cfg, method: "GET" }));
    const res = await http.request<{ ok: boolean; calls: number }>({
      url: "/retry",
      method: "POST",
    });
    expect(res.status).toBe(200);
    expect(res.data.ok).toBe(true);
    expect(calls).toBe(2);
    expect(methods.every((m) => m === "GET")).toBe(true);
    server.stop(true);
  });
});
