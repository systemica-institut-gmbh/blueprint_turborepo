import { z } from "zod";

export const cookieSchema = z.object({
  essential: z.array(z.string()).min(2),
  external: z.object({
    accepted: z.array(z.string()).optional(),
    declined: z.array(z.string()).optional(),
  }),
  policyVersion: z.string().min(1),
  source: z.enum(["manual", "banner", "api"]).optional(),
});

export type CookiePayload = z.infer<typeof cookieSchema>;

export const cookieByNameSchema = z.object({
  name: z.string().min(1),
});

export type CookieByNamePayload = z.infer<typeof cookieByNameSchema>;

// Response schemas
export const cookiePolicyResponseSchema = z.object({
  success: z.boolean(),
  data: z
    .object({
      version: z.string(),
      lastUpdated: z.string(),
      categories: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          description: z.string(),
          required: z.boolean(),
        }),
      ),
    })
    .optional(),
});

export const cookieConsentResponseSchema = z.object({
  success: z.boolean(),
  data: z
    .object({
      essential: z.array(z.string()),
      external: z.object({
        accepted: z.array(z.string()).optional(),
        declined: z.array(z.string()).optional(),
      }),
      policyVersion: z.string(),
      consentedAt: z.string().optional(),
    })
    .optional(),
});

export const successResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});

export const errorResponseSchema = z.object({
  success: z.boolean(),
  error: z.string(),
});
