import { z } from "zod";

export const createContactSchema = z.object({
  titlePrefix: z.string().min(1),
  title: z.string().nullable().optional(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.email().min(1),
  message: z.string().min(1),
  toEmail: z.email().min(1),
  attachment: z
    .instanceof(File)
    .meta({ openapi: { type: "string", format: "binary" } })
    .optional(),
});

export type CreateContactPayload = z.infer<typeof createContactSchema>;
