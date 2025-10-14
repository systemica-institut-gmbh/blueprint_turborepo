import type { Response as HttpsResponse } from "@repo/https";
import { createInitGuard } from "@repo/utils";
import { createBunnyStorageClient } from "../clients/storage/bunny";
import { getBunnyPullBaseUrl } from "../configs/bunny";
import type {
  BunnyStorageClient,
  StorageRequestOptions,
} from "../clients/storage/bunny";
import { mapBunnyError } from "../errors/bunny";

const checksumHeader = "Content-MD5";

export type BunnyApiResponse<T = unknown> = HttpsResponse<T> | Response;

export interface UploadFileInput {
  key: string;
  body: BodyInit | null;
  contentType?: string;
  checksum?: string;
  headers?: HeadersInit;
  signal?: AbortSignal;
  raw?: boolean;
}

export interface DownloadFileInput {
  key: string;
  headers?: HeadersInit;
  signal?: AbortSignal;
  raw?: boolean;
}

export interface DeleteFileInput {
  key: string;
  headers?: HeadersInit;
  signal?: AbortSignal;
  raw?: boolean;
}

export interface BunnyApi {
  uploadFile<T = unknown>(input: UploadFileInput): Promise<BunnyApiResponse<T>>;
  downloadFile<T = unknown>(
    input: DownloadFileInput,
  ): Promise<BunnyApiResponse<T>>;
  deleteFile<T = unknown>(input: DeleteFileInput): Promise<BunnyApiResponse<T>>;
}

export { getBunnyPullBaseUrl };

function ensureHeaders(init?: HeadersInit): Headers {
  if (init instanceof Headers) return new Headers(init);
  if (Array.isArray(init)) return new Headers(init);
  if (init && typeof init === "object")
    return new Headers(init as Record<string, string>);
  return new Headers();
}

function toRequestOptions(input: {
  headers?: HeadersInit;
  signal?: AbortSignal;
  raw?: boolean;
}): StorageRequestOptions {
  const { headers, signal, raw } = input;
  return { headers, signal, raw };
}

const bunnyClientGuard = createInitGuard({ create: createBunnyStorageClient });

export async function warmupBunnyApi(): Promise<void> {
  await bunnyClientGuard.warmup();
}

export function __resetBunnyApiForTests__(): void {
  bunnyClientGuard.reset();
}

export interface BunnyApiOptions {
  client?: BunnyStorageClient;
}

export function createBunnyApi(options?: BunnyApiOptions): BunnyApi {
  const customClient = options?.client ?? null;

  return {
    async uploadFile<T = unknown>({
      key,
      body,
      contentType,
      checksum,
      headers,
      signal,
      raw,
    }: UploadFileInput) {
      if (body == null) {
        throw new TypeError("uploadFile requires a body");
      }
      const normalizedHeaders = ensureHeaders(headers);
      if (contentType && !normalizedHeaders.has("Content-Type")) {
        normalizedHeaders.set("Content-Type", contentType);
      }
      if (checksum && !normalizedHeaders.has(checksumHeader)) {
        normalizedHeaders.set(checksumHeader, checksum);
      }
      try {
        const client = customClient ?? (await bunnyClientGuard.init());
        const res = await client.putObject<T>(key, body, {
          ...toRequestOptions({ headers: normalizedHeaders, signal, raw }),
        });
        return res as BunnyApiResponse<T>;
      } catch (err) {
        throw mapBunnyError(err);
      }
    },
    async downloadFile<T = unknown>({
      key,
      headers,
      signal,
      raw,
    }: DownloadFileInput) {
      try {
        const client = customClient ?? (await bunnyClientGuard.init());
        const res = await client.getObject<T>(key, {
          ...toRequestOptions({ headers, signal, raw }),
        });
        return res as BunnyApiResponse<T>;
      } catch (err) {
        throw mapBunnyError(err);
      }
    },
    async deleteFile<T = unknown>({
      key,
      headers,
      signal,
      raw,
    }: DeleteFileInput) {
      try {
        const client = customClient ?? (await bunnyClientGuard.init());
        const res = await client.deleteObject(key, {
          ...toRequestOptions({ headers, signal, raw }),
        });
        return res as BunnyApiResponse<T>;
      } catch (err) {
        throw mapBunnyError(err);
      }
    },
  };
}
