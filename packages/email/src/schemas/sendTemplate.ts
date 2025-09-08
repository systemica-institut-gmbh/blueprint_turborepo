import { z } from "zod";

export const sendTemplateEmailSchema = z.object({
  to: z.union([z.string().email(), z.array(z.string().email())]),
  subject: z.string().min(1),
  contentFileName: z.string().min(1),
  baseData: z.record(z.string(), z.any()).optional(),
  greetingsData: z.record(z.string(), z.any()).optional(),
  contentData: z.record(z.string(), z.any()).optional(),
});

export type SendTemplateEmailBody = z.infer<typeof sendTemplateEmailSchema>;

// Schema used by the routes to support either template rendering or raw html/text payloads
export const sendEmailSchema = z
  .object({
    to: z.union([z.string().email().min(3), z.array(z.string().email().min(3)).min(1)]),
    from: z
      .preprocess((v) => (v === "" ? undefined : v), z.string().email().min(3))
      .optional(),
    subject: z.string().min(1),
    template: z
      .object({
        contentFileName: z.string().min(1),
        baseData: z.record(z.string(), z.any()).optional(),
        contentData: z.record(z.string(), z.any()).optional(),
        greetingsData: z.record(z.string(), z.any()).optional(),
      })
      .optional(),
    html: z.string().optional(),
    text: z.string().optional(),
    headers: z.record(z.string(), z.string()).optional(),
    messageIdSeed: z.string().optional(),
  })
  .refine((v) => Boolean(v.template) || Boolean(v.html) || Boolean(v.text), {
    message: "Provide either template or html/text",
    path: ["template"],
  });

export type SendEmailBody = z.infer<typeof sendEmailSchema>;
