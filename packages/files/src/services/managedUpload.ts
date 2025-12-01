import { nanoid } from "nanoid";
import type { RequestFileUploadFromBufferInput } from "../schemas/files";
import { requestFileUploadFromBuffer } from "../processors/requestFileUploadFromBuffer";
import { deleteFile } from "../processors/deleteFile";
import { File as FileModel, FileProvider } from "../models/file";
import type { File as FileDoc } from "../models/file";
import {
  normalizeStorageKey,
  buildCdnUrl,
  stripLeadingSlashes,
} from "../utils/storage";

export interface CreateFileFromBufferOptions {
  buffer: Buffer | Blob;
  mime: string;
  type: string;
  fileName?: string;
  targetPath?: string;
  uploader?: RequestFileUploadFromBufferInput["uploader"];
  metadata?: Record<string, unknown>;
  extraFields?: RequestFileUploadFromBufferInput["extraFields"];
}

interface CreateFileFromBufferResult {
  file: FileDoc;
}

export async function createFileFromBuffer(
  options: CreateFileFromBufferOptions,
): Promise<CreateFileFromBufferResult> {
  const storageKey = resolveTargetPath(options);
  const cdnUrl = buildCdnUrl(storageKey);

  if (!cdnUrl) {
    throw new Error(
      "BUNNY_PULL_ZONE_URL is not configured. Cannot determine CDN URL.",
    );
  }

  const filename = sanitizeFilename(options.fileName);
  const size = determineSize(options.buffer);

  const metadata: Record<string, unknown> = {
    ...(options.metadata ?? {}),
    status: "pending",
  };
  if (metadata.source === undefined) {
    metadata.source = "files";
  }

  const fileDoc = await FileModel.create({
    uploader: undefined,
    uploaderModel: options.uploader?.model,
    provider: FileProvider.BUNNY,
    type: options.type,
    mimetype: options.mime,
    size,
    path: storageKey,
    filename,
    cdnUrl,
    isEncrypted: false,
    envelope: null,
    metadata,
  });

  try {
    await requestFileUploadFromBuffer({
      buffer: options.buffer,
      targetPath: storageKey,
      mime: options.mime,
      fileName: filename,
      uploader: options.uploader,
      extraFields: {
        ...options.extraFields,
        file_id: fileDoc._id.toString(),
      },
    });
  } catch (error) {
    await FileModel.findByIdAndDelete(fileDoc._id).catch(() => undefined);
    throw error;
  }

  return { file: fileDoc.toObject() as FileDoc };
}

export async function deleteFileById(id: string): Promise<void> {
  const record = await FileModel.findById(id);
  if (!record) {
    return;
  }

  const pointer = record.cdnUrl || record.path;
  if (!pointer) {
    await FileModel.findByIdAndDelete(id).catch(() => undefined);
    return;
  }

  await deleteFile(pointer);
}

function resolveTargetPath(options: CreateFileFromBufferOptions): string {
  const provided = options.targetPath?.trim();
  if (provided && provided.length > 0) {
    return normalizeStorageKey(provided);
  }

  const safeName = filenameSlug(options.fileName) || nanoid();
  return normalizeStorageKey(`uploads/${nanoid()}-${safeName}`);
}

function sanitizeFilename(name?: string): string {
  if (!name || name.trim().length === 0) {
    return `file-${Date.now()}`;
  }
  return stripLeadingSlashes(name.trim());
}

function filenameSlug(name?: string): string {
  if (!name) return "";
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function determineSize(input: Buffer | Blob): number {
  if (Buffer.isBuffer(input)) {
    return input.length;
  }
  return input.size;
}
