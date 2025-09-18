/* eslint-disable turbo/no-undeclared-env-vars */
import axios, { type AxiosInstance } from "axios";
import {
  defaultFileApiClientOptions,
  type FileApiAuth,
  type FileApiClientOptions,
} from "./config.ts";

let cachedClient: AxiosInstance | null = null;
let currentAuth: FileApiAuth = defaultFileApiClientOptions.auth;
let currentBaseUrl: string = defaultFileApiClientOptions.baseUrl;
let currentTimeoutMs: number = defaultFileApiClientOptions.requestTimeoutMs;

const applyAuthHeaders = (client: AxiosInstance, auth: FileApiAuth) => {
  // reset first
  delete (client.defaults.headers.common as Record<string, string>)[
    "X-API-Key"
  ];
  delete (client.defaults.headers.common as Record<string, string>)[
    "Authorization"
  ];
  if (auth.type === "apiKey") {
    (client.defaults.headers.common as Record<string, string>)["X-API-Key"] =
      auth.apiKey;
  } else if (auth.type === "bearer") {
    (client.defaults.headers.common as Record<string, string>)[
      "Authorization"
    ] = `Bearer ${auth.token}`;
  }
};

export const getFileApiBaseUrl = (): string => {
  const env = process.env.FILEAPI_BASE_URL;
  const base =
    env && env.length > 0 ? env : defaultFileApiClientOptions.baseUrl;
  return base.replace(/\/+$/, "");
};

export const getFileApi = (
  options?: Pick<FileApiClientOptions, "baseUrl" | "auth" | "requestTimeoutMs">,
): AxiosInstance => {
  const baseUrl = (options?.baseUrl ?? getFileApiBaseUrl()).replace(/\/+$/, "");
  const timeout = options?.requestTimeoutMs ?? currentTimeoutMs;
  const auth = options?.auth ?? currentAuth;

  if (
    !cachedClient ||
    baseUrl !== currentBaseUrl ||
    timeout !== currentTimeoutMs
  ) {
    cachedClient = axios.create({
      baseURL: baseUrl,
      timeout,
      validateStatus: () => true,
    });
    currentBaseUrl = baseUrl;
    currentTimeoutMs = timeout;
  }
  currentAuth = auth;
  applyAuthHeaders(cachedClient, currentAuth);
  return cachedClient;
};

export const setFileApiAuth = (auth: FileApiAuth): void => {
  currentAuth = auth;
  if (cachedClient) applyAuthHeaders(cachedClient, currentAuth);
};
