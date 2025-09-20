// Core types based on the provided OpenAPI schema (manually crafted)

export type AuthConfig =
  | { type: "none" }
  | { type: "apiKey"; apiKey: string }
  | { type: "bearer"; token: string };

export interface HealthResponse {
  status: "ok" | string;
}

export interface FeaturesResponse {
  features: Array<{
    name: string;
    description?: string;
    scopes?: string[];
    params?: Record<string, unknown>;
  }>;
}

export interface TaskScheduledResponse {
  task_id: string;
  message?: string;
}

export interface TaskStatusResponse {
  task_id: string;
  status: "PENDING" | "STARTED" | "SUCCESS" | "FAILURE" | string;
  result?: unknown;
  error?: string;
  s3?: {
    bucket?: string;
    key?: string;
    download_url?: string; // may be provided by service
  };
}

export interface ValidationErrorItem {
  loc: Array<string | number>;
  msg: string;
  type: string;
}

export interface HTTPValidationError {
  detail?: ValidationErrorItem[];
}

export interface SignatureValidationResponse {
  valid: boolean;
  signer?: {
    commonName?: string;
    organization?: string;
    serialNumber?: string;
  };
  timestamp?: string;
  reason?: string;
}

export interface WebsocketStatsResponse {
  connections?: number;
  uptimeSeconds?: number;
}

export interface TokenIssueResponse {
  token: string;
}

export type ProcessingScopes = Record<string, boolean>;

export interface CreateTaskOptions {
  // JSON string per API, but we accept object and stringify internally
  processing_options?: Record<string, unknown>;
}

// Runtime config types for fileapi
export type FileApiRuntimeConfig = {
  service?: { baseUrl?: string; requestTimeoutMs?: number };
  auth?: AuthConfig;
  defaultScopes?: Record<string, unknown>;
  websocket?: {
    enabled?: boolean;
    statsCheck?: boolean;
  };
  apiKey?: string; // Stored API key for automatic token refresh
  [key: string]: unknown;
};

export type FileApiConfigs = { default: FileApiRuntimeConfig } & Record<
  string,
  FileApiRuntimeConfig
>;
