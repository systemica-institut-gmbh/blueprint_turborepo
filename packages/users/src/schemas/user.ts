import { z } from "zod";

export const getAllUsersSchema = z.object({
  page: z.coerce.number().optional().default(1),
  limit: z.coerce.number().optional().default(10),
  search: z.string().optional(),
  isArchived: z
    .string()
    .transform((v) =>
      v ? v.split(",").map((archived) => archived.trim() === "true") : [],
    )
    .pipe(z.array(z.boolean()))
    .optional(),
  dueInvoices: z
    .string()
    .transform((v) => v?.trim() === "true")
    .pipe(z.boolean())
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
      .any()
      .refine(
        (v) =>
          v &&
          typeof v === "object" &&
          typeof (v as any).arrayBuffer === "function",
        {
          message: "Invalid file",
        },
      ) as any,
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

// JSON variant for when no file upload is sent
export const updateUserJsonSchema = updateUserSchema.omit({ avatar: true });
export type UpdateUserJsonPayload = z.infer<typeof updateUserJsonSchema>;

// Multipart form variant that REQUIRES avatar
export const updateUserFormSchema = z.object({
  // Accept File-like objects (File/Blob) as long as they support arrayBuffer()
  avatar: (
    z
      .any()
      .refine(
        (v) =>
          v &&
          typeof v === "object" &&
          typeof (v as any).arrayBuffer === "function",
        {
          message: "Invalid file",
        },
      ) as any
  ).optional(),
  title: z.string().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  contactNumber: z.string().optional(),
  website: z.string().optional(),
  address: z
    .object({
      streetAndHouseNumber: z.string(),
      postcode: z.string(),
      location: z.string(),
      country: z.string(),
    })
    .optional(),
  dob: z.string().optional(),
});
export type UpdateUserFormPayload = z.infer<typeof updateUserFormSchema>;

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
  attachments: (
    z
      .any()
      .refine(
        (v) =>
          v &&
          typeof v === "object" &&
          typeof (v as any).arrayBuffer === "function",
        {
          message: "Invalid file",
        },
      ) as any
  ).optional(),
});

export type HandleUserSendEmailPayload = z.infer<
  typeof handleUserSendEmailSchema
>;
