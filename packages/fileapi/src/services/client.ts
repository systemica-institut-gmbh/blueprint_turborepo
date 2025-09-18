import type { AxiosInstance } from "axios";
import { getFileApi, setFileApiAuth } from "../configs/fileapi.ts";
import {
  defaultFileApiClientOptions,
  type FileApiClientOptions,
  type FileApiAuth,
} from "../configs/config.ts";
import type {
  FeaturesResponse,
  HealthResponse,
  SignatureValidationResponse,
  TaskScheduledResponse,
  TaskStatusResponse,
  TokenIssueResponse,
  WebsocketStatsResponse,
} from "../interfaces/types.ts";

export class FileApiClient {
  private readonly http: AxiosInstance;
  private readonly defaultScopes: Record<string, boolean>;
  private readonly options: Required<
    Pick<FileApiClientOptions, "apiKeyEnvVar" | "autoAuthenticate">
  >;
  private auth: FileApiAuth;

  constructor(options?: FileApiClientOptions) {
    const merged = {
      ...defaultFileApiClientOptions,
      ...(options ?? {}),
    };
    this.auth = merged.auth;
    this.http = getFileApi({
      baseUrl: merged.baseUrl,
      requestTimeoutMs: merged.requestTimeoutMs,
      auth: this.auth,
    });
    this.defaultScopes = merged.defaultScopes ?? {};
    this.options = {
      apiKeyEnvVar: merged.apiKeyEnvVar,
      autoAuthenticate: merged.autoAuthenticate,
    };

    // Optional auto-authenticate: exchange API key from env for a bearer token
    if (this.options.autoAuthenticate) {
      const apiKey = process.env[this.options.apiKeyEnvVar];
      if (apiKey && apiKey.length > 0) {
        // fire and forget; user can await authenticate() explicitly if needed
        this.authenticate(apiKey).catch(() => {
          /* noop */
        });
      }
    }
  }

  async authenticate(apiKey?: string): Promise<void> {
    const key = apiKey || process.env[this.options.apiKeyEnvVar] || "";
    if (!key) return;
    const res = await this.http.post<TokenIssueResponse>(
      "/auth/token",
      undefined,
      {
        headers: { "X-API-Key": key },
      },
    );
    if (res.status < 200 || res.status >= 300)
      throw new Error(`Issue token failed: ${res.status}`);
    const token = res.data.token;
    if (token) {
      this.auth = { type: "bearer", token };
      setFileApiAuth(this.auth);
    }
  }

  // GET /
  async health(): Promise<HealthResponse> {
    const res = await this.http.get<HealthResponse>("/");
    if (res.status < 200 || res.status >= 300)
      throw new Error(`Health check failed: ${res.status}`);
    return res.data;
  }

  // GET /features
  async features(): Promise<FeaturesResponse> {
    const res = await this.http.get<FeaturesResponse>("/features");
    if (res.status < 200 || res.status >= 300)
      throw new Error(`Features fetch failed: ${res.status}`);
    return res.data;
  }

  // POST /tasks
  async createTask(input: {
    file: Blob | File | ArrayBuffer | Uint8Array;
    processing_options?: Record<string, unknown>;
  }): Promise<TaskScheduledResponse> {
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
    // API uses processing_options; keep a copy under options for forward/backward compatibility
    const jsonOptions = JSON.stringify(mergedOptions);
    form.append("processing_options", jsonOptions);
    form.append("options", jsonOptions);

    const res = await this.http.post<TaskScheduledResponse>("/tasks", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    if (res.status < 200 || res.status >= 300)
      throw new Error(`Create task failed: ${res.status}`);
    return res.data;
  }

  // POST /tasks/{processor_name}
  async createProcessorTask(
    processorName: string,
    input: {
      file: Blob | File | ArrayBuffer | Uint8Array;
      options?: Record<string, unknown>;
    },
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
    // API expects `options` here; include processing_options as well for consistency
    form.append("options", jsonOptions);
    form.append("processing_options", jsonOptions);

    const res = await this.http.post<TaskScheduledResponse>(
      `/tasks/${encodeURIComponent(processorName)}`,
      form,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    if (res.status < 200 || res.status >= 300)
      throw new Error(`Create processor task failed: ${res.status}`);
    return res.data;
  }

  // GET /tasks/{task_id}
  async getTaskStatus(taskId: string): Promise<TaskStatusResponse> {
    const res = await this.http.get<TaskStatusResponse>(
      `/tasks/${encodeURIComponent(taskId)}`,
    );
    if (res.status < 200 || res.status >= 300)
      throw new Error(`Get task status failed: ${res.status}`);
    return res.data;
  }

  // GET /files/{task_id} - Return a stream/blob for download
  async downloadResult(taskId: string): Promise<Blob> {
    const res = await this.http.get<Blob>(
      `/files/${encodeURIComponent(taskId)}`,
      { responseType: "blob" },
    );
    if (res.status < 200 || res.status >= 300)
      throw new Error(`Download failed: ${res.status}`);
    return res.data as unknown as Blob;
  }

  // POST /files/signatures
  async validateSignature(
    file: Blob | File | ArrayBuffer | Uint8Array,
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
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    if (res.status < 200 || res.status >= 300)
      throw new Error(`Signature validation failed: ${res.status}`);
    return res.data;
  }

  // POST /auth/token - Uses X-API-Key header, returns token
  async issueToken(apiKey: string): Promise<TokenIssueResponse> {
    const res = await this.http.post<TokenIssueResponse>(
      "/auth/token",
      undefined,
      {
        headers: { "X-API-Key": apiKey },
      },
    );
    if (res.status < 200 || res.status >= 300)
      throw new Error(`Issue token failed: ${res.status}`);
    return res.data;
  }

  // WS helper endpoints (HTTP GETs returning JSON)
  async wsStats(): Promise<WebsocketStatsResponse> {
    const res = await this.http.get<WebsocketStatsResponse>("/ws/stats");
    if (res.status < 200 || res.status >= 300)
      throw new Error(`WS stats failed: ${res.status}`);
    return res.data;
  }

  async wsHealth(): Promise<HealthResponse> {
    const res = await this.http.get<HealthResponse>("/ws/health");
    if (res.status < 200 || res.status >= 300)
      throw new Error(`WS health failed: ${res.status}`);
    return res.data;
  }
}
