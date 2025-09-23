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


export const brandingDataSchema = z.object({
  // Logo properties
  logoSrc: z.string().optional(),
  logoHref: z.string().optional(),
  logoAltText: z.string().optional(),
  logoWidth: z.number().optional(),
  logoHeight: z.number().optional(),
  logoAlt: z.string().optional(), // Added missing logoAlt property

  // Color properties
  primaryColor: z.string().optional(),
  secondaryColor: z.string().optional(),
  backgroundColor: z.string().optional(),
  textColor: z.string().optional(),

  // CSS variables for email theming
  cssVariables: z.record(z.string(), z.string()),

  // Text content
  companyName: z.string().optional(),
  companyAddress: z.string().optional(),
  companyWebsite: z.string().optional(),

  // Sender information
  senderName: z.string().optional(),
  senderTitle: z.string().optional(),
  senderClosingName: z.string().optional(),
  senderFooterName: z.string().optional(),
  senderStreetAddress: z.string().optional(),
  senderPlace: z.string().optional(),
  senderPostCode: z.string().optional(),

  // Tax identification
  senderVatOrTaxId: z.string().optional(),
  senderTelephone: z.string().optional(),
  senderEmailAddress: z.string().optional(),
  senderWebAddress: z.string().optional(),
});

export const brandingOverridesSchema = z.union([
  brandingDataSchema,
  z.null(),
]);

export type brandingData = z.infer<typeof brandingDataSchema>;
export type brandingOverrides = z.infer<typeof brandingOverridesSchema>;

