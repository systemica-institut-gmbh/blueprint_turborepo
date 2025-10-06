import type { RequestConfig, Response as HttpsResponse } from "@repo/https";
import { mapBunnyError } from "../../errors/bunny";
import {
  createBunnyClientContext,
  type BunnyClientContext,
  type BunnyClientOptions,
} from "../base";

export type StorageClientConfig = BunnyClientOptions;

export interface StorageClient {
  getObject(
    key: string,
    cfg?: Omit<RequestConfig, "url" | "method">,
  ): Promise<Response>;
  headObject(
    key: string,
    cfg?: Omit<RequestConfig, "url" | "method">,
  ): Promise<Response>;
  deleteObject(
    key: string,
    cfg?: Omit<RequestConfig, "url" | "method">,
  ): Promise<Response>;
  putObject(
    key: string,
    body: BodyInit | null,
    cfg?: Omit<RequestConfig, "url" | "method" | "data">,
  ): Promise<Response>;
  list(
    prefix: string,
    cfg?: Omit<RequestConfig, "url" | "method">,
  ): Promise<Response>;
}

export function createStorageClient(
  config?: StorageClientConfig,
): StorageClient {
  const { http, composePath, withAccessKey } = createBunnyClientContext(config);

  const toNativeResponse = (
    res: Response | globalThis.Response | HttpsResponse,
  ): Response => {
    if (res instanceof Response) {
      return res;
    }

    if (
      res &&
      typeof res === "object" &&
      "status" in res &&
      "headers" in res &&
      "data" in res
    ) {
      const { status, headers: initHeaders, data } = res as HttpsResponse;
      const headers =
        initHeaders instanceof Headers
          ? new Headers(initHeaders)
          : new Headers(initHeaders as HeadersInit | undefined);

      let body: BodyInit | null | undefined = null;
      if (data == null) {
        body = null;
      } else if (
        typeof data === "string" ||
        (typeof Blob !== "undefined" && data instanceof Blob) ||
        data instanceof ArrayBuffer ||
        data instanceof Uint8Array ||
        (typeof FormData !== "undefined" && data instanceof FormData) ||
        (typeof URLSearchParams !== "undefined" &&
          data instanceof URLSearchParams) ||
        (typeof ReadableStream !== "undefined" &&
          data instanceof ReadableStream)
      ) {
        body = data as BodyInit;
      } else {
        if (!headers.has("content-type")) {
          headers.set("content-type", "application/json");
        }
        body = JSON.stringify(data);
      }

      return new Response(body, { status, headers });
    }

    throw new TypeError("Unexpected response type from Bunny HTTP client");
  };

  return {
    async getObject(key, cfg) {
      const path = composePath(key);
      try {
        const res = await http.request({
          ...(withAccessKey(cfg) as RequestConfig),
          url: path,
          method: "GET",
          raw: true,
        });
        return toNativeResponse(res);
      } catch (err) {
        throw mapBunnyError(err);
      }
    },
    async headObject(key, cfg) {
      const path = composePath(key);
      try {
        // Bunny Storage does not officially expose HEAD; allow callers to inspect
        // the response to detect availability while treating it as best-effort.
        const res = await http.request({
          ...(withAccessKey(cfg) as RequestConfig),
          url: path,
          method: "HEAD",
          raw: true,
          validateStatus: () => true,
        });
        return toNativeResponse(res);
      } catch (err) {
        throw mapBunnyError(err);
      }
    },
    async deleteObject(key, cfg) {
      const path = composePath(key);
      try {
        const res = toNativeResponse(
          await http.request({
            ...(withAccessKey(cfg) as RequestConfig),
            url: path,
            method: "DELETE",
            raw: true,
            validateStatus: () => true,
          }),
        );
        if ([200, 204, 404].includes(res.status)) return res;
        const classified = mapBunnyError(
          Object.assign(new Error(`Unexpected status ${res.status}`), {
            status: res.status,
          }),
        );
        throw classified;
      } catch (err) {
        throw mapBunnyError(err);
      }
    },
    async putObject(key, body, cfg) {
      const path = composePath(key);
      try {
        const res = await http.request({
          ...(withAccessKey(cfg) as RequestConfig),
          url: path,
          method: "PUT",
          data: body,
          raw: true,
          validateStatus: (s) => s === 201,
        });
        return toNativeResponse(res);
      } catch (err) {
        throw mapBunnyError(err);
      }
    },
    async list(prefix, cfg) {
      const path = composePath(prefix, { directory: true });
      try {
        const res = await http.request({
          ...(withAccessKey(cfg) as RequestConfig),
          url: path,
          method: "GET",
          raw: true,
        });
        return toNativeResponse(res);
      } catch (err) {
        throw mapBunnyError(err);
      }
    },
  };
}
