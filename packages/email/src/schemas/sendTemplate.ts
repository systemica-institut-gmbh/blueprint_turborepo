import { z } from "zod";

export const sendTemplateEmailSchema = z.object({
  to: z.union([z.string().email(), z.array(z.string().email())]),
  subject: z.string().min(1),
  contentFileName: z.string().min(1),
  baseData: z.record(z.string(), z.any()).optional(),
  greetingsData: z.record(z.string(), z.any()).optional(),
  contentData: z.record(z.string(), z.any()).optional(),
  attachments: z.any().optional(),
  cc: z.union([z.string().email(), z.array(z.string().email())]).optional(),
  bcc: z.union([z.string().email(), z.array(z.string().email())]).optional(),
  replyTo: z.string().email().optional(),
});

export type SendTemplateEmailBody = z.infer<typeof sendTemplateEmailSchema>;
