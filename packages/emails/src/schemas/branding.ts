import { z } from "zod";

export const upsertBrandingSchema = z.object({
  logoSrc: z.string().url().optional(),
  logoHref: z.string().url().optional(),
  logoAlt: z.string().optional(),
  senderFooterName: z.string().optional(),
  senderStreetAddress: z.string().optional(),
  senderPlace: z.string().optional(),
  senderPostCode: z.string().optional(),
  senderVATorTaxID: z.string().optional(),
  senderTelephone: z.string().optional(),
  senderEmailAddress: z.string().email().optional(),
  senderWebAddress: z.string().optional(),
  senderClosingName: z.string().optional(),
});

export type UpsertBrandingBody = z.infer<typeof upsertBrandingSchema>;
