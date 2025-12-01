import { z } from "zod";

export const createContactSchema = z.object({
  titlePrefix: z.string().min(1),
  title: z.string().nullable().optional(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email().min(1),
  message: z.string().min(1),
  toEmail: z.string().email().min(1),
  attachment: z
    .any()
    .refine(
      (v) =>
        v &&
        typeof v === "object" &&
        typeof (v as any).arrayBuffer === "function",
      { message: "Invalid file" },
    )
    .optional(),
});

export type CreateContactPayload = z.infer<typeof createContactSchema>;
