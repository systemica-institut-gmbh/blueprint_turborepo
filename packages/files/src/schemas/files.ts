import { z } from "zod";

export const uploaderSchema = z.object({
  id: z.string().min(1, "uploader.id is required"),
  model: z.string().min(1, "uploader.model is required"),
});

const extraFieldValueSchema = z.union([z.string(), z.number(), z.boolean()]);

export const fileUploadMetadataSchema = z.object({
  targetPath: z.string().trim().min(1, "targetPath is required"),
  fileName: z.string().trim().min(1).optional(),
  uploader: uploaderSchema.optional(),
  mime: z.string().trim().min(1).optional(),
  scopes: z.array(z.string().trim().min(1)).optional(),
  extraFields: z.record(z.string(), extraFieldValueSchema).optional(),
});

const bufferLikeSchema = z.custom<Buffer | Blob>((value) => {
  if (!value) {
    return false;
  }
  if (Buffer.isBuffer(value)) {
    return true;
  }
  if (typeof Blob !== "undefined" && value instanceof Blob) {
    return true;
  }
  return false;
}, "buffer must be a Buffer or Blob");

export const requestFileUploadFromBufferInputSchema =
  fileUploadMetadataSchema.extend({
    buffer: bufferLikeSchema,
  });

export const requestFileUploadFromPathInputSchema =
  fileUploadMetadataSchema.extend({
    filePath: z.string().trim().min(1, "filePath is required"),
  });

export const finalizeFileUploadInputSchema = z.object({
  payload: z
    .object({
      task_id: z.string().min(1),
      status: z.string().min(1),
      extra_fields: z.object({}).passthrough().optional(),
    })
    .passthrough(),
});

export const downloadFileInputSchema = z.object({
  file: z
    .object({
      path: z.string().trim().min(1),
      mimetype: z.string().trim().min(1),
      envelope: z.record(z.string(), z.unknown()).optional(),
      isEncrypted: z.boolean(),
      uploader: z
        .object({
          id: z.string().min(1).optional(),
          model: z.string().min(1).optional(),
        })
        .optional(),
    })
    .passthrough(),
  autoDecrypt: z.boolean().optional().default(true),
});

export const deleteFileInputSchema = z.object({
  path: z.string().trim().min(1),
  removeRecord: z.boolean().optional().default(false),
  fileId: z.string().trim().min(1).optional(),
});

export type RequestFileUploadFromBufferInput = z.infer<
  typeof requestFileUploadFromBufferInputSchema
>;
export type RequestFileUploadFromPathInput = z.infer<
  typeof requestFileUploadFromPathInputSchema
>;
export type DownloadFileInput = z.infer<typeof downloadFileInputSchema>;
export type DeleteFileInput = z.infer<typeof deleteFileInputSchema>;
