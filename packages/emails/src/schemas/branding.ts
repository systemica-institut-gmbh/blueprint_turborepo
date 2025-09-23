import { z } from "zod";

const brandingFields = {
  logoSrc: z.string().url().optional(),
  logoHref: z.string().url().optional(),
  logoAlt: z.string().optional(),
  senderFooterName: z.string().optional(),
  senderStreetAddress: z.string().optional(),
  senderPlace: z.string().optional(),
  senderPostCode: z.string().optional(),
  senderVatOrTaxId: z.string().optional(),
  senderTelephone: z.string().optional(),
  senderEmailAddress: z.string().email().optional(),
  senderWebAddress: z.string().optional(),
  senderClosingName: z.string().optional(),
} as const;

const baseSchema = z.object(brandingFields).strict();

export const upsertBrandingSchema = baseSchema.superRefine((data, ctx) => {
  const allowedFields = Object.keys(brandingFields);
  const inputFields = Object.keys(data);
  const invalidFields = inputFields.filter(key => !allowedFields.includes(key));
  
  if (invalidFields.length > 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Invalid field(s) provided: ${invalidFields.join(', ')}. Allowed fields are: ${allowedFields.join(', ')}`,
      path: invalidFields
    });
  }
});

export type UpsertBrandingBody = z.infer<typeof upsertBrandingSchema>;
