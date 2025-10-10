import { nanoid } from "nanoid";
import { z } from "zod";

import {
  createFileApi,
  type SanitizeValidateMalwareScanInput,
} from "@repo/https-fileapi";

import {
  requestFileUploadFromBufferInputSchema,
  type RequestFileUploadFromBufferInput,
} from "../schemas/files";
import { stripUrlSearchAndHash } from "../utils/storage";

export interface RequestFileUploadFromBufferProcessorOptions {
  fileApi?: ReturnType<typeof createFileApi>;
  idFactory?: () => string;
  sanitizeOptions?: Pick<
    SanitizeValidateMalwareScanInput,
    "options" | "webhookSecurity"
  >;
}

function toFormFile(buffer: Buffer | Blob, mime?: string): Blob {
  if (buffer instanceof Blob) {
    return buffer;
  }
  const bytes = new Uint8Array(buffer);
  return new Blob([bytes], { type: mime ?? "application/octet-stream" });
}

function toJobId(
  input: RequestFileUploadFromBufferInput,
  idFactory: () => string,
): string {
  const existing = input.extraFields?.job_id;
  if (existing == null) {
    return idFactory();
  }
  return String(existing);
}

function buildWebhookUrl(jobId: string): string {
  const base = process.env.FILEAPI_WEBHOOK_BASE_URL;
  if (!base) {
    throw new Error("FILEAPI_WEBHOOK_BASE_URL is not set");
  }
  const url = new URL(base);
  url.searchParams.set("job_id", jobId);
  return url.toString();
}

function buildExtraFields(
  input: z.infer<typeof requestFileUploadFromBufferInputSchema>,
  jobId: string,
  normalizedTargetPath: string,
): Record<string, string | number | boolean> {
  const extras: Record<string, string | number | boolean> = {
    job_id: jobId,
    target_path: normalizedTargetPath,
    mime: input.mime ?? "application/octet-stream",
    ...(input.extraFields ?? {}),
  };

  if (input.uploader) {
    extras.uploader_id = input.uploader.id;
    extras.uploader_model = input.uploader.model;
  }

  if (input.fileName) {
    extras.original_file_name = input.fileName;
  }

  return extras;
}

function getFileApiFacade(
  facade: ReturnType<typeof createFileApi> | undefined,
): ReturnType<typeof createFileApi> {
  if (facade) {
    return facade;
  }
  return createFileApi();
}

export async function requestFileUploadFromBuffer(
  input: RequestFileUploadFromBufferInput,
  options: RequestFileUploadFromBufferProcessorOptions = {},
): Promise<Response> {
  const parsed = requestFileUploadFromBufferInputSchema.parse(input);
  const normalizedTargetPath = stripUrlSearchAndHash(parsed.targetPath);
  if (!normalizedTargetPath) {
    throw new Error(
      "targetPath resolved to an empty value after normalization",
    );
  }

  const fileApi = getFileApiFacade(options.fileApi);
  const idFactory = options.idFactory ?? nanoid;

  const jobId = toJobId(parsed, idFactory);
  const webhookUrl = buildWebhookUrl(jobId);

  const response = await fileApi.sanitizeValidateMalwareScanFile({
    webhookUrl,
    file: toFormFile(parsed.buffer, parsed.mime),
    fileName: parsed.fileName ?? normalizedTargetPath.split("/").pop(),
    options: options.sanitizeOptions?.options,
    webhookSecurity: options.sanitizeOptions?.webhookSecurity,
    extraFields: buildExtraFields(parsed, jobId, normalizedTargetPath),
  } satisfies SanitizeValidateMalwareScanInput);

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `FileAPI task request failed (${response.status} ${response.statusText}): ${text}`,
    );
  }
  return response;
}
