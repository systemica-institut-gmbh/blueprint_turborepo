import { createInitGuard } from "@repo/utils";
import { createHttps, type Instance, type RequestConfig } from "@repo/https";
import { resolveEnvFileApiConfig } from "../configs/fileapi";
import { mapFileApiError } from "../errors/fileapi";

const TOKEN_REFRESH_MARGIN_MS = 30_000;

interface CachedTokenMeta {
  token: string;
  expiresAt?: number;
}

export interface FileApiClient {
  instance: Instance;
  getAuthToken(force?: boolean): Promise<string>;
  reset(): void;
}

function createFileApiClient(): FileApiClient {
  const config = resolveEnvFileApiConfig();

  let cachedInstance: Instance | null = null;
  let cachedToken: CachedTokenMeta | null = null;

  const ensureInstance = (): Instance => {
    if (cachedInstance) return cachedInstance;

    const client = createHttps({
      baseURL: config.baseUrl,
      timeout: config.requestTimeoutMs,
      retry: {
        retries: 3,
        baseDelayMs: 200,
        retryOnHTTP: [408, 425, 429, 500, 502, 503, 504],
      },
    });

    client.interceptors.response.use(
      (response) => response,
      (error) => {
        throw mapFileApiError(error);
      },
    );

    client.defaults.authManager = {
      header: "authorization",
      scheme: "Bearer",
      getToken: async () => getOrRefreshToken(),
      refreshToken: async () => getOrRefreshToken(true),
    };

    cachedInstance = client;
    return client;
  };

  const requestToken = async (client: Instance): Promise<CachedTokenMeta> => {
    if (!config.apiKey) {
      throw new Error("FILEAPI_API_KEY is not configured");
    }

    const response = await client.request({
      url: `${config.baseUrl}/auth/token`,
      method: "POST",
      headers: { "X-API-Key": config.apiKey },
      auth: { type: "none" },
      raw: false,
    } satisfies RequestConfig);

    const data = (await response.jsonSafe<any>()) ?? {};
    const token = String(data.token ?? "").trim();
    if (!token) {
      throw new Error("FileAPI token response missing token");
    }

    const expiresIn =
      typeof data.expires_in === "number" ? data.expires_in : undefined;
    const expiresAt = expiresIn ? Date.now() + expiresIn * 1000 : undefined;

    return { token, expiresAt };
  };

  const getOrRefreshToken = async (force = false): Promise<string> => {
    const client = ensureInstance();

    if (!force && cachedToken) {
      const { token, expiresAt } = cachedToken;
      if (!expiresAt || expiresAt - TOKEN_REFRESH_MARGIN_MS > Date.now()) {
        return token;
      }
    }

    cachedToken = await requestToken(client);
    return cachedToken.token;
  };

  return {
    get instance() {
      return ensureInstance();
    },
    getAuthToken: getOrRefreshToken,
    reset() {
      cachedInstance = null;
      cachedToken = null;
    },
  } satisfies FileApiClient;
}

const fileApiClientGuard = createInitGuard({ create: createFileApiClient });

export async function warmupFileApiClient(): Promise<void> {
  await fileApiClientGuard.warmup();
}

export function resetFileApiClient(): void {
  fileApiClientGuard.reset();
}

export async function getFileApiInstance(): Promise<Instance> {
  const client = await fileApiClientGuard.init();
  return client.instance;
}

export async function getFileApiToken(force = false): Promise<string> {
  const client = await fileApiClientGuard.init();
  return client.getAuthToken(force);
}
