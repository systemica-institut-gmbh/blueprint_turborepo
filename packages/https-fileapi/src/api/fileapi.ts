import type { Instance } from "@repo/https";
import {
  getFileApiInstance,
  getFileApiToken,
  resetFileApiClient,
  warmupFileApiClient,
} from "../clients/fileapi";
import {
  validateWebhookUrl,
  type WebhookSecurityOptions,
} from "../utils/webhook";

function ensureHeaders(init?: HeadersInit): Headers {
  if (init instanceof Headers) return new Headers(init);
  if (Array.isArray(init)) return new Headers(init);
  if (init && typeof init === "object") {
    return new Headers(init as Record<string, string>);
  }
  return new Headers();
}

function prepareFormData(
  file: Blob | File | undefined,
  fileName: string | undefined,
  options: Record<string, unknown> | undefined,
  extraFields: Record<string, string | number | boolean> | undefined,
): FormData {
  const form = new FormData();
  if (file) {
    form.append("file", file, fileName);
  }
  if (options) {
    form.append("options", JSON.stringify(options));
  }
  if (extraFields) {
    for (const [key, value] of Object.entries(extraFields)) {
      form.append(key, String(value));
    }
  }
  return form;
}

async function ensureWebhookUrl(
  url: string,
  security?: WebhookSecurityOptions,
): Promise<string> {
  const sanitized = await validateWebhookUrl(url, security);
  return sanitized.toString();
}

export interface SanitizeValidateMalwareScanInput {
  file?: Blob | File;
  fileName?: string;
  webhookUrl: string;
  options?: Record<string, unknown>;
  extraFields?: Record<string, string | number | boolean>;
  webhookSecurity?: WebhookSecurityOptions;
}

export interface DownloadFileInput {
  taskId: string;
}

export interface ValidateSignatureInput {
  file: Blob | File;
  fileName?: string;
}

export interface FileApi {
  sanitizeValidateMalwareScanFile(
    input: SanitizeValidateMalwareScanInput,
  ): Promise<Response>;
  downloadFile(input: DownloadFileInput): Promise<Response>;
  validateSignature(input: ValidateSignatureInput): Promise<Response>;
}

export interface FileApiTokenProvider {
  getToken(): Promise<string>;
}

export interface FileApiOptions {
  client?: Instance;
  tokenProvider?: FileApiTokenProvider;
}

const DEFAULT_TASK_OPTIONS = {
  scope_filesize_check: true,
  scope_malware_scan: true,
  scope_validation: true,
} as const;

export async function warmupFileApi(): Promise<void> {
  await warmupFileApiClient();
}

export function __resetFileApiForTests__(): void {
  resetFileApiClient();
}

export function createFileApi(options?: FileApiOptions): FileApi {
  const customClient = options?.client;
  const tokenProvider = options?.tokenProvider;

  const resolveClient = async (): Promise<Instance> => {
    if (customClient) {
      return customClient;
    }
    return await getFileApiInstance();
  };

  const resolveToken = async (): Promise<string> => {
    if (tokenProvider) {
      return tokenProvider.getToken();
    }
    return await getFileApiToken();
  };

  return {
    async sanitizeValidateMalwareScanFile({
      file,
      fileName,
      webhookUrl,
      options: taskOptions,
      extraFields,
      webhookSecurity,
    }) {
      const client = await resolveClient();
      const token = await resolveToken();

      const sanitizedWebhookUrl = await ensureWebhookUrl(
        webhookUrl,
        webhookSecurity,
      );

      const body = prepareFormData(
        file,
        fileName,
        {
          ...DEFAULT_TASK_OPTIONS,
          ...(taskOptions ?? {}),
          webhook_url: sanitizedWebhookUrl,
        },
        extraFields,
      );

      return client.request({
        url: "/tasks",
        method: "POST",
        data: body as BodyInit,
        headers: { authorization: `Bearer ${token}` },
        raw: true,
      });
    },

    async downloadFile({ taskId }) {
      if (!taskId || taskId.trim().length === 0) {
        throw new Error("taskId is required");
      }

      const client = await resolveClient();
      const token = await resolveToken();

      return client.request({
        url: `/files/${encodeURIComponent(taskId)}`,
        method: "GET",
        headers: { authorization: `Bearer ${token}` },
        raw: true,
      });
    },

    async validateSignature({ file, fileName }) {
      if (!file) {
        throw new TypeError("file is required for validateSignature");
      }

      const client = await resolveClient();
      const token = await resolveToken();

      const body = prepareFormData(file, fileName, undefined, undefined);

      return client.request({
        url: "/files/signatures",
        method: "POST",
        data: body as BodyInit,
        headers: { authorization: `Bearer ${token}` },
        raw: true,
      });
    },
  } satisfies FileApi;
}
