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
