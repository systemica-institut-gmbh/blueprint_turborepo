import { z } from "zod";
import { requestOptionsSchema } from "../base";

export type StorageRequestOptions = z.infer<typeof requestOptionsSchema>;

export const storageKeySchema = z
  .string()
  .trim()
  .min(1, "Key is required")
  .max(1024, "Key is too long");

export const headersSchema = z
  .record(z.string(), z.string())
  .transform((value) => (value ? { ...value } : value))
  .optional();

export const getObjectInputSchema = z.object({
  key: storageKeySchema,
  headers: headersSchema,
  request: requestOptionsSchema.default({}),
});

export const deleteObjectInputSchema = z.object({
  key: storageKeySchema,
  headers: headersSchema,
  request: requestOptionsSchema.default({}),
});

export const putObjectInputSchema = z.object({
  key: storageKeySchema,
  body: z.custom<BodyInit | null>((value) => value !== undefined, {
    message: "Body is required",
  }),
  headers: headersSchema,
  contentType: z.string().trim().min(1).optional(),
  checksum: z.string().trim().min(1).optional(),
  request: requestOptionsSchema.default({}),
});

export type GetObjectInput = z.infer<typeof getObjectInputSchema>;
export type DeleteObjectInput = z.infer<typeof deleteObjectInputSchema>;
export type PutObjectInput = z.infer<typeof putObjectInputSchema>;
