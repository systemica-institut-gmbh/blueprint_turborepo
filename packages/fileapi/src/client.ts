import axios, { type AxiosInstance } from "axios";
import {
  defaultFileApiClientOptions,
  type FileApiClientOptions,
  type FileApiAuth,
} from "./config.ts";
import type {
  FeaturesResponse,
  HealthResponse,
  SignatureValidationResponse,
  TaskScheduledResponse,
  TaskStatusResponse,
  TokenIssueResponse,
  WebsocketStatsResponse,
} from "./types.ts";

function applyAuthHeaders(instance: AxiosInstance, auth: FileApiAuth): void {
  delete (instance.defaults.headers.common as Record<string, string>)[
    "X-API-Key"
  ];
  delete (instance.defaults.headers.common as Record<string, string>)[
    "Authorization"
  ];
  if (auth.type === "apiKey") {
    (instance.defaults.headers.common as Record<string, string>)["X-API-Key"] =
      auth.apiKey;
  } else if (auth.type === "bearer") {
    (instance.defaults.headers.common as Record<string, string>)[
      "Authorization"
    ] = `Bearer ${auth.token}`;
  }
}

function ensureOk<T>(res: { status: number; data: T }, label: string): T {
  if (res.status < 200 || res.status >= 300) {
    const body: unknown = (res as unknown as { data?: unknown }).data;
    const snippet =
      body == null
        ? ""
        : typeof body === "string"
          ? body.slice(0, 300)
          : JSON.stringify(body, null, 2).slice(0, 300);
    throw new Error(
      `${label} failed: ${res.status}${snippet ? ` - ${snippet}` : ""}`,
    );
  }
  return res.data;
}

export class FileApiClient {
  private readonly http: AxiosInstance;
  private readonly defaultScopes: Record<string, boolean>;
  private readonly options: Required<
    Pick<FileApiClientOptions, "apiKeyEnvVar" | "autoAuthenticate">
  >;
  private auth: FileApiAuth;

  constructor(options?: FileApiClientOptions & { http?: AxiosInstance }) {
    const merged = {
      ...defaultFileApiClientOptions,
      ...(options ?? {}),
    };
    this.auth = merged.auth;

    const baseURL = (
      merged.baseUrl || defaultFileApiClientOptions.baseUrl
    ).replace(/\/+$/, "");

    this.http =
      options?.http ??
      axios.create({
        baseURL,
        timeout: merged.requestTimeoutMs,
        validateStatus: () => true,
      });
    applyAuthHeaders(this.http, this.auth);

    this.defaultScopes = merged.defaultScopes ?? {};
    this.options = {
      apiKeyEnvVar: merged.apiKeyEnvVar,
      autoAuthenticate: merged.autoAuthenticate,
    };

    if (this.options.autoAuthenticate) {
      const apiKey = process.env[this.options.apiKeyEnvVar];
      if (apiKey && apiKey.length > 0) {
        // fire-and-forget
        this.authenticate(apiKey).catch(() => {
          /* noop */
        });
      }
    }
  }

  async authenticate(
    apiKey?: string,
    opts?: { signal?: AbortSignal },
  ): Promise<void> {
    const key = apiKey || process.env[this.options.apiKeyEnvVar] || "";
    if (!key) return;
    const res = await this.http.post<TokenIssueResponse>(
      "/auth/token",
      undefined,
      {
        headers: { "X-API-Key": key },
        signal: opts?.signal,
      },
    );
    const data = ensureOk(res, "Issue token");
    const token = data.token;
    if (token) {
      this.auth = { type: "bearer", token };
      applyAuthHeaders(this.http, this.auth);
    }
  }

  // GET /
  async health(opts?: { signal?: AbortSignal }): Promise<HealthResponse> {
    const res = await this.http.get<HealthResponse>("/", {
      signal: opts?.signal,
    });
    return ensureOk(res, "Health check");
  }

  // GET /features
  async features(opts?: { signal?: AbortSignal }): Promise<FeaturesResponse> {
    const res = await this.http.get<FeaturesResponse>("/features", {
      signal: opts?.signal,
    });
    return ensureOk(res, "Features fetch");
  }

  // POST /tasks
  async createTask(
    input: {
      file: Blob | File | ArrayBuffer | Uint8Array;
      processing_options?: Record<string, unknown>;
    },
    opts?: { signal?: AbortSignal },
  ): Promise<TaskScheduledResponse> {
    const form = new FormData();
    const filePart =
      input.file instanceof Blob
        ? input.file
        : new Blob([input.file as ArrayBuffer | Uint8Array]);
    const name =
      (filePart as unknown as { name?: string })?.name ?? "upload.bin";
    form.append("file", filePart, name);

    const mergedOptions = {
      ...this.defaultScopes,
      ...(input.processing_options ?? {}),
    };
    const jsonOptions = JSON.stringify(mergedOptions);
    form.append("processing_options", jsonOptions);
    form.append("options", jsonOptions);

    const res = await this.http.post<TaskScheduledResponse>("/tasks", form, {
      signal: opts?.signal,
      // Do not set Content-Type manually; allow boundary to be set automatically
    });
    return ensureOk(res, "Create task");
  }

  // POST /tasks/{processor_name}
  async createProcessorTask(
    processorName: string,
    input: {
      file: Blob | File | ArrayBuffer | Uint8Array;
      options?: Record<string, unknown>;
    },
    opts?: { signal?: AbortSignal },
  ): Promise<TaskScheduledResponse> {
    const form = new FormData();
    const filePart =
      input.file instanceof Blob
        ? input.file
        : new Blob([input.file as ArrayBuffer | Uint8Array]);
    const name =
      (filePart as unknown as { name?: string })?.name ?? "upload.bin";
    form.append("file", filePart, name);
    const merged = { ...this.defaultScopes, ...(input.options ?? {}) };
    const jsonOptions = JSON.stringify(merged);
    form.append("options", jsonOptions);
    form.append("processing_options", jsonOptions);

    const res = await this.http.post<TaskScheduledResponse>(
      `/tasks/${encodeURIComponent(processorName)}`,
      form,
      { signal: opts?.signal },
    );
    return ensureOk(res, "Create processor task");
  }

  // GET /tasks/{task_id}
  async getTaskStatus(
    taskId: string,
    opts?: { signal?: AbortSignal },
  ): Promise<TaskStatusResponse> {
    const res = await this.http.get<TaskStatusResponse>(
      `/tasks/${encodeURIComponent(taskId)}`,
      { signal: opts?.signal },
    );
    return ensureOk(res, "Get task status");
  }

  // GET /files/{task_id} - Return binary data
  async downloadResult(
    taskId: string,
    opts?: { signal?: AbortSignal },
  ): Promise<ArrayBuffer> {
    const res = await this.http.get<ArrayBuffer>(
      `/files/${encodeURIComponent(taskId)}`,
      { responseType: "arraybuffer", signal: opts?.signal },
    );
    return ensureOk(res, "Download");
  }

  // POST /files/signatures
  async validateSignature(
    file: Blob | File | ArrayBuffer | Uint8Array,
    opts?: { signal?: AbortSignal },
  ): Promise<SignatureValidationResponse> {
    const form = new FormData();
    const filePart =
      file instanceof Blob
        ? file
        : new Blob([file as ArrayBuffer | Uint8Array]);
    const name =
      (filePart as unknown as { name?: string })?.name ?? "document.pdf";
    form.append("file", filePart, name);
    const res = await this.http.post<SignatureValidationResponse>(
      "/files/signatures",
      form,
      { signal: opts?.signal },
    );
    return ensureOk(res, "Signature validation");
  }

  // POST /auth/token - Uses X-API-Key header, returns token
  async issueToken(
    apiKey: string,
    opts?: { signal?: AbortSignal },
  ): Promise<TokenIssueResponse> {
    const res = await this.http.post<TokenIssueResponse>(
      "/auth/token",
      undefined,
      {
        headers: { "X-API-Key": apiKey },
        signal: opts?.signal,
      },
    );
    return ensureOk(res, "Issue token");
  }

  // WS helper endpoints (HTTP GETs returning JSON)
  async wsStats(opts?: {
    signal?: AbortSignal;
  }): Promise<WebsocketStatsResponse> {
    const res = await this.http.get<WebsocketStatsResponse>("/ws/stats", {
      signal: opts?.signal,
    });
    return ensureOk(res, "WS stats");
  }

  async wsHealth(opts?: { signal?: AbortSignal }): Promise<HealthResponse> {
    const res = await this.http.get<HealthResponse>("/ws/health", {
      signal: opts?.signal,
    });
    return ensureOk(res, "WS health");
  }
}
