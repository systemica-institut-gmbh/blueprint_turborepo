import { z } from "zod";
import mongoose from "mongoose";

export const getAllUsersSchema = z.object({
  page: z.coerce.number().optional().default(1),
  limit: z.coerce.number().optional().default(10),
  filter: z
    .string()
    .transform((v) => JSON.parse(v || "{}"))
    .pipe(
      z
        .object({
          search: z.string(),
          isArchived: z.array(z.boolean()),
          dueInvoices: z.boolean(),
        })
        .partial()
    )
    .optional(),
  simplified: z.string().optional(),
});

export type ValidatedGetAllUsersSchema = z.infer<typeof getAllUsersSchema>;

export const userIdSchema = z.object({
  id: z
    .string()
    .min(1)
    .refine((id) => mongoose.isValidObjectId(id), {
      message: "Invalid user id",
      path: ["id"],
    }),
});

export type ValidatedUserIdSchema = z.infer<typeof userIdSchema>;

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

export type ValidatedUpdateUserSchema = z.infer<typeof updateUserSchema>;

export const updateUserNoteSchema = z.object({
  note: z.string(),
  id: z
    .string()
    .min(1)
    .refine((id) => mongoose.isValidObjectId(id), {
      message: "Invalid user id",
      path: ["id"],
    }),
});

export type ValidatedUpdateUserNoteSchema = z.infer<
  typeof updateUserNoteSchema
>;

export const getUserInvoiceIdSchema = z.object({
  id: z.string().refine((val) => mongoose.isValidObjectId(val), {
    message: "Invalid id",
    path: ["id"],
  }),
});

export type ValidatedGetUserInvoiceIdSchema = z.infer<
  typeof getUserInvoiceIdSchema
>;

export const handleUserAccountLockSchema = z.object({
  userId: z.string().refine((val) => mongoose.isValidObjectId(val), {
    message: "Invalid user id",
    path: ["userId"],
  }),
  lock: z.boolean(),
  reason: z.string(),
});

export type ValidatedHandleUserAccountLockSchema = z.infer<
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

export type ValidatedHandleUserSendEmailSchema = z.infer<
  typeof handleUserSendEmailSchema
>;
