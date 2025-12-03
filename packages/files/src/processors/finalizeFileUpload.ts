import { createFileApi, type DownloadFileInput } from "@repo/https-fileapi";
import {
  createBunnyApi,
  type BunnyApi,
  type UploadFileInput,
  type DeleteFileInput,
} from "@repo/https-bunny";
import { encryptBuffer } from "../utils/encryption";
import { File, FileProvider } from "../models/file";
import type { File as FileDoc } from "../models/file";
import { finalizeFileUploadInputSchema } from "../schemas/files";
import {
  normalizeStorageKey,
  buildCdnUrl,
  stripUrlSearchAndHash,
} from "../utils/storage";
import { normalizeFilename, normalizeMime } from "../utils/metadata";

export interface FinalizeFileUploadOptions {
  fileApi?: ReturnType<typeof createFileApi>;
  bunnyApi?: BunnyApi;
  pullBaseResolver?: () => string;
}

export interface FinalizeFileUploadResult {
  file: FileDoc;
}

export async function finalizeFileUpload(
  input: unknown,
  options: FinalizeFileUploadOptions = {},
): Promise<FinalizeFileUploadResult> {
  const fileApi = options.fileApi ?? createFileApi();
  const download = async (taskId: string) =>
    (options.fileApi ?? fileApi).downloadFile({
      taskId,
    } satisfies DownloadFileInput);
  const bunny = options.bunnyApi ?? createBunnyApi();
  const { payload } = finalizeFileUploadInputSchema.parse(input);

  const taskId = payload.task_id as string;
  const extra = payload.extra_fields ?? {};
  const targetPath = stripUrlSearchAndHash(
    String(extra.target_path ?? "").trim(),
  );
  if (!taskId || !targetPath) {
    throw new Error("Webhook payload missing required fields");
  }

  const storageKey = normalizeStorageKey(targetPath);

  const mime = normalizeMime(extra.mime);
  const filename = normalizeFilename(extra.original_file_name, storageKey);

  const downloadResponse = await download(taskId);

  if (!downloadResponse.ok) {
    const text = await downloadResponse.text().catch(() => "");
    throw new Error(
      `Failed to download processed file (${downloadResponse.status}): ${text}`,
    );
  }

  const arrayBuffer = await downloadResponse.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const uploadPayload = await prepareUploadPayload(buffer);
  const uploadInput: UploadFileInput = {
    key: storageKey,
    body: uploadPayload.body,
    contentType: mime,
  } satisfies UploadFileInput;

  try {
    await bunny.uploadFile(uploadInput);
  } catch (error) {
    await bunny
      .deleteFile({ key: storageKey } satisfies DeleteFileInput)
      .catch(() => undefined);
    throw error;
  }

  const cdnUrl = buildCdnUrl(storageKey, {
    pullBaseResolver: options.pullBaseResolver,
  });
  if (!cdnUrl) {
    await bunny
      .deleteFile({ key: storageKey } satisfies DeleteFileInput)
      .catch(() => undefined);
    throw new Error("Bunny pull zone URL is not configured");
  }

  const metadata = {
    ...(buildMetadata(extra, taskId) ?? {}),
    status: "ready",
  };

  const fileId = (extra as Record<string, unknown>).file_id;
  const fileDoc = await upsertFileRecord({
    fileId: fileId ? String(fileId) : undefined,
    storageKey,
    filename,
    mime,
    uploadPayload,
    cdnUrl,
    metadata,
  });

  return { file: fileDoc };
}

import type { Envelope } from "@repo/encryption";
import { Buffer } from "node:buffer";

interface UploadPayload {
  body: BodyInit | null;
  envelope?: Envelope;
  size: number;
}

async function prepareUploadPayload(buffer: Buffer): Promise<UploadPayload> {
  const encrypted = await encryptBuffer(buffer);
  const { ciphertext, envelope } = encrypted;
  const body = Buffer.from(ciphertext);
  return {
    body,
    envelope,
    size: ciphertext.length,
  } satisfies UploadPayload;
}

function buildMetadata(
  extra: Record<string, unknown>,
  taskId: string,
): Record<string, unknown> | undefined {
  const metadata = { ...extra } as Record<string, unknown>;
  delete metadata.target_path;
  delete metadata.mime;
  delete metadata.original_file_name;
  delete metadata.file_id;

  metadata.task_id = taskId;

  return Object.keys(metadata).length > 0 ? metadata : undefined;
}

interface UpsertInput {
  fileId?: string;
  storageKey: string;
  filename: string;
  mime: string;
  uploadPayload: UploadPayload;
  cdnUrl: string;
  metadata?: Record<string, unknown>;
}

async function upsertFileRecord({
  fileId,
  storageKey,
  filename,
  mime,
  uploadPayload,
  cdnUrl,
  metadata,
}: UpsertInput): Promise<FileDoc> {
  if (fileId) {
    const existing = await File.findById(fileId);
    if (existing) {
      existing.size = uploadPayload.size;
      existing.mimetype = mime;
      existing.path = storageKey;
      existing.filename = filename;
      existing.cdnUrl = cdnUrl;
      existing.isEncrypted = true;
      existing.envelope = uploadPayload.envelope;
      existing.metadata = {
        ...(existing.metadata ?? {}),
        ...(metadata ?? {}),
      };
      await existing.save();
      return existing.toObject() as FileDoc;
    }
  }

  const created = await File.create({
    provider: FileProvider.BUNNY,
    type: mime,
    mimetype: mime,
    size: uploadPayload.size,
    path: storageKey,
    filename,
    cdnUrl,
    isEncrypted: true,
    envelope: uploadPayload.envelope,
    metadata,
  });
  return created.toObject() as FileDoc;
}
