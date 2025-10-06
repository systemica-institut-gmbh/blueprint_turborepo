import { z } from "zod";

export const fileApiWebhookPayloadSchema = z.object({
  task_id: z.string().min(1),
  status: z.enum(["ok", "error", "malware-detected", "processor-exception"]),
  message: z.string().nullable().optional(),
  filename: z.string().nullable().optional(),
  download_url: z.string().url().nullable().optional(),
  timestamp: z.number().int(),
  idempotency_key: z.string().min(1),
});

export type FileApiWebhookPayload = z.infer<typeof fileApiWebhookPayloadSchema>;
