import { z } from "zod";

export const sendTemplateEmailSchema = z.object({
  to: z.union([z.string().email(), z.array(z.string().email())]),
  subject: z.string().min(1),
  contentFileName: z.string().min(1),
  baseData: z.record(z.string(), z.any()).optional(),
  greetingsData: z.record(z.string(), z.any()).optional(),
  contentData: z.record(z.string(), z.any()).optional(),
});

export type sendTemplateEmailBody = z.infer<typeof sendTemplateEmailSchema>;

const attachmentSchema = z.object({
  filename: z.string().min(1).optional(),
  content: z.any().optional(), // when sending raw content (Buffer/base64/string)
  path: z.string().min(1).optional(), // when referencing a file path or URL
  contentType: z.string().optional(),
  encoding: z.string().optional(),
  cid: z.string().optional(),
  contentDisposition: z.enum(["inline", "attachment"]).optional(),
});

const addressObjectSchema = z.object({
  address: z.string().email().min(3),
  name: z.string().optional(),
});

const addressLikeSchema: z.ZodType<any> = z.union([
  z.string().email().min(3),
  addressObjectSchema,
  z.array(z.union([z.string().email().min(3), addressObjectSchema])).min(1),
]);

// Schema used by the routes to support either template rendering or raw html/text payloads
export const sendEmailSchema = z
  .object({
    to: addressLikeSchema,
    cc: addressLikeSchema.optional(),
    bcc: addressLikeSchema.optional(),
    replyTo: addressLikeSchema.optional(),
    fromAlias: z.string().optional(),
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
    attachments: z.array(attachmentSchema).optional(),
    ics: z.string().optional(),
    messageIdSeed: z.string().optional(),
  })
  .refine((v) => Boolean(v.template) || Boolean(v.html) || Boolean(v.text), {
    message: "Provide either template or html/text",
    path: ["template"],
  });

export type sendEmailBody = z.infer<typeof sendEmailSchema>;

export const emailMessageSchema = z.record(z.string(), z.string());
export const baseDataSchema = z.object({
  emailSubject: z.string(),
});

export const greetingsDataSchema = z.object({
  recipientGreetingName: z.string(),
});

export const smtpTemplateSchema = z.object({
  contentFileName: z.string(),
  baseData: baseDataSchema,
  greetingsData: greetingsDataSchema,
  contentData: emailMessageSchema,
});

export type emailMessage = z.infer<typeof emailMessageSchema>;
export type baseData = z.infer<typeof baseDataSchema>;
export type greetingsData = z.infer<typeof greetingsDataSchema>;
export type smtpTemplate = z.infer<typeof smtpTemplateSchema>;

