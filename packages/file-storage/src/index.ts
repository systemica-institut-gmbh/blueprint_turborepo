// Public API entry
export {
  getBunnyApi as bunnyApi,
  getBunnyPullBaseUrl,
  getBunnyStorageZone,
} from "./configs/bunny";
export * from "./models/file";
export * from "./processors/uploadFileFromPath";
export * from "./processors/uploadFileFromBuffer";
export * from "./processors/deleteFile";
export * from "./processors/deleteFolder";
export * from "./processors/downloadFile";
export * from "./processors/transformers";

// Backwards-compatible aliases for historic app imports
export async function uploadFileBufferProcessor(
  buffer: Buffer,
  pathname: string,
  options?: {
    extension?: string;
    mime?: string;
    encrypt?: boolean;
    uploader?: { id: any; model: "User" | "Client" };
  },
): Promise<string> {
  const { uploadFileFromBuffer } = await import(
    "./processors/uploadFileFromBuffer"
  );
  const doc = await uploadFileFromBuffer(buffer, pathname, options as any);
  return (doc as any)?.path ?? pathname;
}

export async function deleteFileProcessor(pathname: string): Promise<void> {
  const { deleteFile } = await import("./processors/deleteFile");
  await deleteFile(pathname);
}
