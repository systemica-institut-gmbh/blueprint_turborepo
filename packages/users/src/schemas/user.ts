import { z } from "zod";

export const getAllUsersSchema = z.object({
  page: z.coerce.number().optional().default(1),
  limit: z.coerce.number().optional().default(10),
  search: z.string().optional(),
  isArchived: z
    .string()
    .transform((v) =>
      v ? v.split(",").map((archived) => archived.trim() === "true") : []
    )
    .meta({ openapi: { type: "string", format: "float" } })
    .optional(),
  dueInvoices: z
    .string()
    .transform((v) => v?.trim() === "true")
    .meta({ openapi: { type: "string", format: "float" } })
    .optional(),
  simplified: z.string().optional(),
});

export type GetAllUsersPayload = z.infer<typeof getAllUsersSchema>;

export const userIdSchema = z.object({
  id: z.string().nonempty(),
});

export type UserIdPayload = z.infer<typeof userIdSchema>;

export const updateUserSchema = z
  .object({
    title: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    contactNumber: z.string(),
    website: z.string(),
    avatar: z
      .instanceof(File)
      .meta({ openapi: { type: "string", format: "binary" } }),
    address: z
      .object({
        streetAndHouseNumber: z.string(),
        postcode: z.string(),
        location: z.string(),
        country: z.string(),
      })
      .optional(),
    dob: z.string(),
  })
  .partial();

export type UpdateUserPayload = z.infer<typeof updateUserSchema>;

export const updateUserNoteSchema = z.object({
  note: z.string().nonempty(),
  id: z.string().nonempty(),
});

export type UpdateUserNoteSchema = z.infer<typeof updateUserNoteSchema>;

export const getUserInvoiceIdSchema = z.object({
  id: z.string().nonempty(),
});

export type GetUserInvoiceIdSchema = z.infer<typeof getUserInvoiceIdSchema>;

export const handleUserAccountLockSchema = z.object({
  userId: z.string().nonempty(),
  lock: z.boolean(),
  reason: z.string(),
});

export type HandleUserAccountLockPayload = z.infer<
  typeof handleUserAccountLockSchema
>;

export const handleUserSendEmailSchema = z.object({
  subject: z.string(),
  userId: z.string(),
  body: z.string(),
  attachments: z
    .instanceof(File)
    .meta({ openapi: { type: "string", format: "binary" } })
    .optional(),
});

export type HandleUserSendEmailPayload = z.infer<
  typeof handleUserSendEmailSchema
>;
