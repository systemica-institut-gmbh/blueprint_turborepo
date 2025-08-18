import { z } from "@repo/shared/config/validation/zodConfig";

export const CookieConsentInputSchema = z.object({
  essential: z.array(z.string()).min(2),
  external: z.object({
    accepted: z.array(z.string()).optional(),
    declined: z.array(z.string()).optional(),
  }),
  policyVersion: z.string().min(1),
  source: z.enum(["manual", "banner", "api"]).optional(),
});

export const setCookieSchema = z.object({
  input: CookieConsentInputSchema,
});

export type ValidateCookieConsentInput = z.infer<
  typeof CookieConsentInputSchema
>;

export const deleteCookieSchema = z.object({
  name: z.string().min(1),
});

export type ValidateDeleteCookieInput = z.infer<typeof deleteCookieSchema>;
