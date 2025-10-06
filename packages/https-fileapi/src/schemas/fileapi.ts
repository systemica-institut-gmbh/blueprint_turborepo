import { z } from "zod";

const hasBlob = typeof Blob !== "undefined";
const hasFile = typeof File !== "undefined";

const filePayloadSchema = z
  .custom<Blob | File | undefined>(
    (value) => {
      if (value === undefined) return true;
      if (hasFile && value instanceof File) return true;
      if (hasBlob && value instanceof Blob) return true;
      return false;
    },
    { message: "Expected a Blob or File" },
  )
  .optional();

const optionsSchema = z.record(z.string(), z.unknown()).optional();

const extraFieldsSchema = z
  .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
  .optional();

export const issueTokenInputSchema = z.object({
  apiKey: z.string().min(1, "API key is required"),
});

export const processFileInputSchema = z.object({
  authToken: z.string().min(1, "Auth token is required"),
  webhookUrl: z.string().url("webhookUrl must be a valid URL"),
  file: filePayloadSchema,
  fileName: z.string().optional(),
  options: optionsSchema,
  extraFields: extraFieldsSchema,
});

export const downloadFileInputSchema = z.object({
  authToken: z.string().min(1, "Auth token is required"),
  taskId: z.string().min(1, "Task ID is required"),
});

export const validateSignatureInputSchema = z.object({
  authToken: z.string().min(1, "Auth token is required"),
  file: filePayloadSchema.refine(
    (value): value is Blob | File => value !== undefined,
    {
      message: "File is required",
    },
  ),
  fileName: z.string().optional(),
});

export type IssueTokenInput = z.infer<typeof issueTokenInputSchema>;
export type ProcessFileInput = z.infer<typeof processFileInputSchema>;
export type DownloadFileInput = z.infer<typeof downloadFileInputSchema>;
export type ValidateSignatureInput = z.infer<
  typeof validateSignatureInputSchema
>;
