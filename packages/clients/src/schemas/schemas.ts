import { z } from "zod";

export enum ClientStatusEnum {
  ACTIVE = "Active",
  INACTIVE = "Inactive",
}

export const clientSchema = z.object({
  firstName: z.string().nonempty().max(24),
  lastName: z.string().nonempty().max(24),
  email: z.string().email().nonempty().max(254),
  status: z.nativeEnum(ClientStatusEnum),
  details: z.object({
    title: z.string().max(24).optional(),
    birthdate: z
      .string()
      .datetime()
      .refine(
        (v) => {
          const today = new Date();
          const minDate = new Date("1900-01-01");
          const birthdate = new Date(v);
          return birthdate < today && birthdate > minDate;
        },
        {
          message: "Birthdate must be in the past and not before 1900",
        },
      ),
    ownCipher: z.string().optional(),
  }),
});

export type ClientPayload = z.infer<typeof clientSchema>;

export const getAllClientsSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).default(24),
  search: z.string().optional(),
  status: z
    .string()
    .transform((v) =>
      v ? v.split(",").map((status) => status.trim() as ClientStatusEnum) : [],
    )
    .pipe(z.array(z.nativeEnum(ClientStatusEnum)))
    .optional(),
});

export type GetAllClientsQuery = z.infer<typeof getAllClientsSchema>;

export const idSchema = z.object({
  id: z.string(),
});

export const updateClientSchema = clientSchema.omit({
  email: true,
  details: true,
});

export type UpdateClientPayload = z.infer<typeof updateClientSchema>;

export const updateClientDetailsSchema = z.object({
  title: z.string().max(24).optional(),
  birthdate: z
    .string()
    .datetime()
    .refine(
      (v) => {
        const today = new Date();
        const minDate = new Date("1900-01-01");
        const birthdate = new Date(v);
        return birthdate < today && birthdate > minDate;
      },
      {
        message: "Birthdate must be in the past and not before 1900",
      },
    ),
  ownCipher: z.string().optional(),
});

export type UpdateClientDetailsPayload = z.infer<
  typeof updateClientDetailsSchema
>;
