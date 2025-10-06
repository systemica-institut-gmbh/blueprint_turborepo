import { createDownloadFileProcessor } from "@repo/https-fileapi";
import {
  createPutObjectProcessor,
  createDeleteObjectProcessor,
} from "@repo/https-bunny";
import { File, FileProvider } from "../models/file";
import type { File as FileDoc } from "../models/file";
import { finalizeFileUploadInputSchema } from "../schemas/files";

export interface FinalizeFileUploadResult {
  file: FileDoc;
}

const downloadFile = createDownloadFileProcessor();
const putObject = createPutObjectProcessor();
const deleteObject = createDeleteObjectProcessor();

export async function finalizeFileUpload(
  input: unknown,
): Promise<FinalizeFileUploadResult> {
  const { payload } = finalizeFileUploadInputSchema.parse(input);

  const taskId = payload.task_id as string;
  const extra = payload.extra_fields ?? {};
  const targetPath = String(extra.target_path ?? "").trim();
  if (!taskId || !targetPath) {
    throw new Error("Webhook payload missing required fields");
  }

  const downloadResponse = await downloadFile({
    authToken: resolveFileApiToken(),
    taskId,
  });

  if (!downloadResponse.ok) {
    const text = await downloadResponse.text().catch(() => "");
    throw new Error(
      `Failed to download processed file (${downloadResponse.status}): ${text}`,
    );
  }

  const arrayBuffer = await downloadResponse.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  try {
    await putObject({
      key: targetPath,
      body: buffer,
      headers: {
        "Content-Type": String(extra.mime ?? "application/octet-stream"),
      },
      request: {},
    });
  } catch (error) {
    await deleteObject({ key: targetPath, request: {} }).catch(() => undefined);
    throw error;
  }

  const fileDoc = await File.create({
    provider: FileProvider.BUNNY,
    type: String(extra.mime ?? "application/octet-stream"),
    mimetype: String(extra.mime ?? "application/octet-stream"),
    size: buffer.length,
    path: targetPath,
    filename:
      typeof extra.original_file_name === "string"
        ? extra.original_file_name
        : targetPath.split("/").pop() ?? targetPath,
    isEncrypted: Boolean(extra.encrypt),
    envelope: extra.envelope,
    metadata: extra,
  });

  return { file: fileDoc.toObject() as FileDoc };
}

function resolveFileApiToken(): string {
  const token = process.env.FILEAPI_SERVICE_TOKEN;
  if (!token) {
    throw new Error("FILEAPI_SERVICE_TOKEN is not set");
  }
  return token;
}

