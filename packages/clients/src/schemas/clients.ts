import { z } from "zod";

export enum ClientStatusEnum {
  ACTIVE = "Active",
  INACTIVE = "Inactive",
}

export const clientSchema = z.object({
  firstName: z.string().nonempty(),
  lastName: z.string().nonempty(),
  email: z.email().nonempty(),
  status: z.enum(ClientStatusEnum),
  details: z.string().nonempty(),
});

export type ClientPayload = z.infer<typeof clientSchema>;

export const getAllClientsSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).default(24),
  filter: z
    .string()
    .transform((v) => JSON.parse(v || "{}"))
    .pipe(
      z
        .object({
          search: z.string(),
          status: z.array(z.enum(ClientStatusEnum)),
        })
        .partial()
    )
    .optional(),
});

export const idSchema = z.object({
  id: z.string(),
});

export const updateClientSchema = clientSchema.omit({
  email: true,
  details: true,
});

export type UpdateClientPayload = z.infer<typeof updateClientSchema>;

export const updateClientDetailsSchema = z.object({
  title: z.string().nonempty(),
  birthdate: z.iso.datetime(),
});

export type UpdateClientDetailsPayload = z.infer<
  typeof updateClientDetailsSchema
>;
