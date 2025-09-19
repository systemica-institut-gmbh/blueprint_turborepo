import axios, { type AxiosInstance } from "axios";
import type {
  AuthConfig,
  FileApiRuntimeConfig,
  FileApiConfigs,
} from "../types/fileapi.ts";

export const configs: FileApiConfigs = {
  default: {
    service: {
      baseUrl: process.env.FILEAPI_BASE_URL || "http://localhost:3888",
      requestTimeoutMs: 60_000,
    },
    auth: { type: "none" },
    defaultScopes: {},
  },
};

let currentConfig: FileApiRuntimeConfig = configs.default;

export function setConfig(configKey: keyof typeof configs): void {
  if (configs[configKey]) currentConfig = configs[configKey];
  else throw new Error(`Config "${String(configKey)}" not found`);
}

export function getConfig(): FileApiRuntimeConfig {
  return currentConfig;
}

export function addConfig(configKey: string): void {
  configs[configKey] = {} as FileApiRuntimeConfig;
}

export function updateConfig(
  configKey: string,
  config: Record<string, unknown>,
): void {
  configs[configKey] = config as FileApiRuntimeConfig;
  if (currentConfig === configs.default && configKey === "default")
    currentConfig = configs.default;
}

let cachedClient: AxiosInstance | null = null;

function applyAuthHeaders(
  instance: AxiosInstance,
  auth: AuthConfig | undefined,
): void {
  delete (instance.defaults.headers.common as Record<string, string>)[
    "X-API-Key"
  ];
  delete (instance.defaults.headers.common as Record<string, string>)[
    "Authorization"
  ];
  if (!auth || auth.type === "none") return;
  if (auth.type === "apiKey")
    (instance.defaults.headers.common as Record<string, string>)["X-API-Key"] =
      auth.apiKey;
  else if (auth.type === "bearer")
    (instance.defaults.headers.common as Record<string, string>)[
      "Authorization"
    ] = `Bearer ${auth.token}`;
}

export function getFileApi(): AxiosInstance {
  const cfg = getConfig();
  const baseURL = (
    cfg.service?.baseUrl ||
    process.env.FILEAPI_BASE_URL ||
    "http://localhost:3888"
  ).replace(/\/+$/, "");
  const timeout = cfg.service?.requestTimeoutMs ?? 60_000;
  if (!cachedClient) {
    cachedClient = axios.create({
      baseURL,
      timeout,
      validateStatus: () => true,
    });
  } else {
    cachedClient.defaults.baseURL = baseURL;
    cachedClient.defaults.timeout = timeout;
  }
  applyAuthHeaders(cachedClient, cfg.auth as AuthConfig | undefined);
  return cachedClient;
}

export function setAuth(auth: AuthConfig): void {
  currentConfig = { ...currentConfig, auth };
  if (cachedClient) applyAuthHeaders(cachedClient, auth);
}
