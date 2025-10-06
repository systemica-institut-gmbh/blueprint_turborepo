import { nanoid } from "nanoid";
import { z } from "zod";

import { createProcessFileProcessor } from "@repo/https-fileapi";

import {
  requestFileUploadFromBufferInputSchema,
  type RequestFileUploadFromBufferInput,
} from "../schemas/files";

type ProcessFileInput = Parameters<ReturnType<typeof createProcessFileProcessor>>[0];

const prepareDefaultScopes = (scopes?: string[]): string[] => {
  if (scopes && scopes.length > 0) {
    return scopes;
  }
  return ["filesize_check", "malware_scan", "validation"];
};

function toFormFile(buffer: Buffer, mime?: string): Blob {
  return new Blob([buffer], { type: mime ?? "application/octet-stream" });
}

export interface RequestFileUploadFromBufferResult {
  jobId: string;
  taskId: string;
  webhookUrl: string;
}

export function createRequestFileUploadFromBufferProcessor() {
  const processFile = createProcessFileProcessor();

  return async function requestFileUploadFromBuffer(
    input: RequestFileUploadFromBufferInput,
  ): Promise<RequestFileUploadFromBufferResult> {
    const parsed = requestFileUploadFromBufferInputSchema.parse(input);

    const jobId = parsed.extraFields?.job_id
      ? String(parsed.extraFields.job_id)
      : nanoid();

    const webhookUrl = buildWebhookUrl(jobId);

    const processInput: ProcessFileInput = {
      authToken: resolveFileApiToken(),
      webhookUrl,
      file: toFormFile(parsed.buffer, parsed.mime),
      fileName: parsed.fileName ?? parsed.targetPath.split("/").pop(),
      options: buildOptions(parsed.scopes),
      extraFields: buildExtraFields(parsed, jobId),
    };

    const response = await processFile(processInput);
    if (!response.ok) {
      const text = await response.text().catch(() => "");
      throw new Error(
        `FileAPI task request failed (${response.status} ${response.statusText}): ${text}`,
      );
    }

    const payload = (await response.json().catch(() => ({}))) as {
      task_id?: string;
      taskId?: string;
    };
    const taskId = payload.task_id ?? payload.taskId;
    if (!taskId) {
      throw new Error("FileAPI response did not include task_id");
    }

    return { jobId, taskId, webhookUrl };
  };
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

function resolveFileApiToken(): string {
  const token = process.env.FILEAPI_SERVICE_TOKEN;
  if (!token) {
    throw new Error("FILEAPI_SERVICE_TOKEN is not set");
  }
  return token;
}

function buildOptions(scopes?: string[]): Record<string, boolean> {
  const allScopes = prepareDefaultScopes(scopes);
  return allScopes.reduce<Record<string, boolean>>((acc, scope) => {
    const key = scope.startsWith("scope_") ? scope : `scope_${scope}`;
    acc[key] = true;
    return acc;
  }, {});
}

function buildExtraFields(
  input: z.infer<typeof requestFileUploadFromBufferInputSchema>,
  jobId: string,
): Record<string, string | number | boolean> {
  const extras: Record<string, string | number | boolean> = {
    job_id: jobId,
    target_path: input.targetPath,
    encrypt: Boolean(input.encrypt),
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

