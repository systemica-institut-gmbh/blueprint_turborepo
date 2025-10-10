import type { RequestConfig, Response as HttpsResponse } from "@repo/https";
import { mapBunnyError } from "../../errors/bunny";
import { createBunnyClientContext } from "../base";

export interface StorageRequestOptions
  extends Omit<RequestConfig, "url" | "method"> {
  raw?: boolean;
}

export interface BunnyStorageClient {
  getObject<T = unknown>(
    key: string,
    options?: StorageRequestOptions,
  ): Promise<Response | HttpsResponse<T>>;
  headObject(
    key: string,
    options?: StorageRequestOptions,
  ): Promise<HttpsResponse | Response>;
  deleteObject(
    key: string,
    options?: StorageRequestOptions,
  ): Promise<Response | HttpsResponse>;
  putObject<T = unknown>(
    key: string,
    body: BodyInit | null,
    options?: StorageRequestOptions,
  ): Promise<Response | HttpsResponse<T>>;
  list<T = unknown>(
    prefix: string,
    options?: StorageRequestOptions,
  ): Promise<Response | HttpsResponse<T>>;
}

export function createBunnyStorageClient(): BunnyStorageClient {
  const { http, composePath, withAccessKey } = createBunnyClientContext();

  const request = async <T = unknown>(
    config: RequestConfig,
    raw: boolean | undefined,
  ): Promise<Response | HttpsResponse<T>> => {
    if (raw === true) {
      const response = await http.request({ ...config, raw: true });
      return response as Response;
    }

    const response = await http.request({ ...config, raw: false });
    return response as HttpsResponse<T>;
  };

  const normalize = (key: string, directory = false) =>
    composePath(key, { directory });

  return {
    async getObject(key, options) {
      const { raw, ...rest } = options ?? {};
      try {
        return await request(
          {
            ...(withAccessKey(rest) as RequestConfig),
            url: normalize(key),
            method: "GET",
          },
          raw,
        );
      } catch (err) {
        throw mapBunnyError(err);
      }
    },
    async headObject(key, options) {
      const { raw, ...rest } = options ?? {};
      try {
        return await request(
          {
            ...(withAccessKey(rest) as RequestConfig),
            url: normalize(key),
            method: "HEAD",
            validateStatus: () => true,
          },
          raw,
        );
      } catch (err) {
        throw mapBunnyError(err);
      }
    },
    async deleteObject(key, options) {
      const { raw, ...rest } = options ?? {};
      try {
        const res = await request(
          {
            ...(withAccessKey(rest) as RequestConfig),
            url: normalize(key),
            method: "DELETE",
            validateStatus: () => true,
          },
          raw,
        );
        const status =
          (res as Response).status ?? (res as HttpsResponse).status ?? 0;
        if ([200, 204, 404].includes(status)) {
          return res;
        }
        throw mapBunnyError(
          Object.assign(new Error(`Unexpected status ${status}`), {
            status,
          }),
        );
      } catch (err) {
        throw mapBunnyError(err);
      }
    },
    async putObject(key, body, options) {
      const { raw, ...rest } = options ?? {};
      try {
        return await request(
          {
            ...(withAccessKey(rest) as RequestConfig),
            url: normalize(key),
            method: "PUT",
            data: body,
            validateStatus: (s: number) => s === 201,
          },
          raw,
        );
      } catch (err) {
        throw mapBunnyError(err);
      }
    },
    async list(prefix, options) {
      const { raw, ...rest } = options ?? {};
      try {
        return await request(
          {
            ...(withAccessKey(rest) as RequestConfig),
            url: normalize(prefix, true),
            method: "GET",
          },
          raw,
        );
      } catch (err) {
        throw mapBunnyError(err);
      }
    },
  };
}
