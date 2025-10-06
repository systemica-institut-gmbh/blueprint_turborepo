import { getFileApiClient, getFileApiConfig } from "../clients/fileapi";
import type {
  IssueTokenInput,
  ProcessFileInput,
  DownloadFileInput,
  ValidateSignatureInput,
} from "../schemas/fileapi";
import {
  issueTokenInputSchema,
  processFileInputSchema,
  downloadFileInputSchema,
  validateSignatureInputSchema,
} from "../schemas/fileapi";
import type { Instance } from "@repo/https";
import {
  validateWebhookUrl,
  type WebhookSecurityOptions,
} from "../utils/webhook";

export interface FileApiProcessorOptions {
  baseUrl?: string;
  timeoutMs?: number;
  client?: Instance;
  webhookSecurity?: WebhookSecurityOptions;
}

function prepareFormData(
  file: ProcessFileInput["file"] | ValidateSignatureInput["file"],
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

function withConfig(options?: FileApiProcessorOptions) {
  const config = getFileApiConfig();
  return {
    baseUrl: options?.baseUrl ?? config.baseUrl,
    client: options?.client ?? getFileApiClient(),
    webhookSecurity: options?.webhookSecurity,
  };
}

export function createIssueTokenProcessor(options?: FileApiProcessorOptions) {
  const { baseUrl, client } = withConfig(options);

  return async function issueToken(input: IssueTokenInput): Promise<Response> {
    const { apiKey } = issueTokenInputSchema.parse(input);
    return client.request({
      url: `${baseUrl}/auth/token`,
      method: "POST",
      headers: { "X-API-Key": apiKey },
      raw: true,
      validateStatus: () => true,
    });
  };
}

export function createProcessFileProcessor(options?: FileApiProcessorOptions) {
  const { baseUrl, client, webhookSecurity } = withConfig(options);

  return async function processFile(
    input: ProcessFileInput,
  ): Promise<Response> {
    const parsed = processFileInputSchema.parse(input);
    const {
      authToken,
      webhookUrl,
      file,
      fileName,
      options: opts,
      extraFields,
    } = parsed;

    const sanitizedWebhookUrl = (
      await validateWebhookUrl(webhookUrl, webhookSecurity)
    ).toString();

    const body = prepareFormData(
      file,
      fileName,
      { ...opts, webhook_url: sanitizedWebhookUrl },
      extraFields,
    );

    return client.request({
      url: `${baseUrl}/tasks`,
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
      data: body,
      raw: true,
      validateStatus: () => true,
    });
  };
}

export function createDownloadFileProcessor(options?: FileApiProcessorOptions) {
  const { baseUrl, client } = withConfig(options);

  return async function downloadFile(
    input: DownloadFileInput,
  ): Promise<Response> {
    const { authToken, taskId } = downloadFileInputSchema.parse(input);
    return client.request({
      url: `${baseUrl}/files/${encodeURIComponent(taskId)}`,
      method: "GET",
      headers: { Authorization: `Bearer ${authToken}` },
      raw: true,
      validateStatus: () => true,
    });
  };
}

export function createValidateSignatureProcessor(
  options?: FileApiProcessorOptions,
) {
  const { baseUrl, client } = withConfig(options);

  return async function validateSignature(
    input: ValidateSignatureInput,
  ): Promise<Response> {
    const parsed = validateSignatureInputSchema.parse(input);
    const { authToken, file, fileName } = parsed;

    const body = prepareFormData(file, fileName, undefined, undefined);

    return client.request({
      url: `${baseUrl}/files/signatures`,
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
      data: body,
      raw: true,
      validateStatus: () => true,
    });
  };
}
