export type FileApiAuth =
  | { type: "apiKey"; apiKey: string }
  | { type: "bearer"; token: string }
  | { type: "none" };

export interface FileApiClientOptions {
  baseUrl?: string;
  auth?: FileApiAuth;
  defaultScopes?: Record<string, boolean>;
  requestTimeoutMs?: number;
  apiKeyEnvVar?: string; // env var name holding API key
  autoAuthenticate?: boolean; // exchange API key for token on client init
}

export const defaultFileApiClientOptions: Required<
  Pick<
    FileApiClientOptions,
    | "baseUrl"
    | "auth"
    | "defaultScopes"
    | "requestTimeoutMs"
    | "apiKeyEnvVar"
    | "autoAuthenticate"
  >
> = {
  baseUrl: "http://localhost:3888",
  auth: { type: "none" },
  defaultScopes: {},
  requestTimeoutMs: 60_000,
  apiKeyEnvVar: "FILEAPI_API_KEY",
  autoAuthenticate: true,
};
