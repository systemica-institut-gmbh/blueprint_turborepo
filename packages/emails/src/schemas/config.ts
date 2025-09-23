import { z } from "zod";

export const emailConfigBaseSchema = z.object({
  emailHost: z.string(),
  emailPort: z.number(),
  emailUser: z.string(),
  emailPassword: z.string(),
  emailFrom: z.string(),
  templateFolderPath: z.string(),
});

export const emailConfigOptionalSchema = z
  .object({
    pool: z.boolean().optional(),
    maxConnections: z.number().optional(),
    maxMessages: z.number().optional(),
    rateDelta: z.number().optional(),
    rateLimit: z.number().optional(),
    connectionTimeout: z.number().optional(),
    greetingTimeout: z.number().optional(),
    socketTimeout: z.number().optional(),
    secure: z.boolean().optional(),
    requireTLS: z.boolean().optional(),
    tlsMinVersion: z.string().optional(),
    rejectUnauthorized: z.boolean().optional(),
    servername: z.string().optional(),
    messageIdDomain: z.string().optional(),
    htmlToTextOptions: z
      .object({
        wordwrap: z.union([z.number(), z.literal(false), z.null()]).optional(),
        preserveNewlines: z.boolean().optional(),
        selectors: z
          .array(
            z.object({
              selector: z.string(),
              format: z.string(),
            })
          )
          .optional(),
      })
      .optional(),
  })
  .catchall(z.any()); // allow additional props


export const emailConfigSchema = emailConfigBaseSchema.merge(
  emailConfigOptionalSchema
);

export const configValidationResultSchema = z.object({
  isValid: z.boolean(),
  errors: z.array(z.string()),
});

export const emailModuleOptionsSchema = z.object({
  strictMode: z.boolean().optional(),
  verbose: z.boolean().optional(),
  validate: z.function({
    input: [emailConfigSchema],
    output: configValidationResultSchema,
  }).optional(),
  envPrefix: z.string().optional(),
});

export const emailTemplateConfigSchema = z
  .object({
    templateFolderPath: z.string(),
    cssVariables: z.record(z.string(), z.string()),

    headerData: z.object({
      logoSrc: z.string(),
      logoHref: z.string(),
      logoAlt: z.string(),
    }),

    footerData: z.object({
      senderFooterName: z.string(),
      senderStreetAddress: z.string(),
      senderPlace: z.string(),
      senderPostCode: z.string(),
      senderVatOrTaxId: z.string(),
      senderTelephone: z.string(),
      senderEmailAddress: z.string(),
      senderWebAddress: z.string(),
    }),

    closingData: z.object({
      senderClosingName: z.string(),
    }),

    emailFrom: z.string(),
    emailHost: z.string(),
    emailPort: z.number(),
    emailUser: z.string(),
    emailPassword: z.string(),

    pool: z.boolean().optional(),
    maxConnections: z.number().optional(),
    maxMessages: z.number().optional(),
    rateDelta: z.number().optional(),
    rateLimit: z.number().optional(),

    connectionTimeout: z.number().optional(),
    greetingTimeout: z.number().optional(),
    socketTimeout: z.number().optional(),
    dnsTimeout: z.number().optional(),

    maxRecipients: z.number().optional(),
    maxTemplateSize: z.number().optional(),

    maxAttachmentSize: z.number().optional(),
    allowedContentTypes: z.array(z.string()).optional(),
    maxConcurrentDownloads: z.number().optional(),
    downloadTimeout: z.number().optional(),

    retryConfig: z
      .object({
        maxAttempts: z.number().optional(),
        baseDelayMs: z.number().optional(),
        maxDelayMs: z.number().optional(),
        jitterFactor: z.number().optional(), // 0-1
      })
      .optional(),

    secure: z.boolean().optional(),
    requireTLS: z.boolean().optional(),
    tlsMinVersion: z.string().optional(),
    rejectUnauthorized: z.boolean().optional(),
    servername: z.string().optional(),
    messageIdDomain: z.string().optional(),

    htmlToTextOptions: z
      .object({
        wordwrap: z.union([z.number(), z.boolean(), z.null()]).optional(),
        preserveNewlines: z.boolean().optional(),
        selectors: z
          .array(
            z.object({
              selector: z.string(),
              format: z.string(),
            })
          )
          .optional(),
      })
      .optional(),
  })
  .catchall(z.any());

export const emailConfigOptionsSchema = z.object({
  env: emailTemplateConfigSchema.partial().optional(),
  customBranding: emailTemplateConfigSchema.partial().optional(),
});

export const configNodeSchema = z
  .object({
    extends: z.union([z.string(), z.array(z.string())]).optional(),
  })
  .catchall(z.any());

export const configRegistrySchema = z.record(z.string(), configNodeSchema);

export const customBrandingDataSchema = z.object({
  logoSrc: z.string().optional(),
  logoHref: z.string().optional(),
  logoAlt: z.string().optional(),
  senderFooterName: z.string().optional(),
  senderStreetAddress: z.string().optional(),
  senderPlace: z.string().optional(),
  senderPostCode: z.string().optional(),
  senderVatOrTaxId: z.string().optional(),
  senderTelephone: z.string().optional(),
  senderEmailAddress: z.string().optional(),
  senderWebAddress: z.string().optional(),
  senderClosingName: z.string().optional(),
});

export type emailConfigBase = z.infer<typeof emailConfigBaseSchema>;
export type emailConfigOptional = z.infer<typeof emailConfigOptionalSchema>;
export type emailConfig = z.infer<typeof emailConfigSchema>;
export type eonfigValidationResult = z.infer<
  typeof configValidationResultSchema
>;
export type emailModuleOptions = z.infer<typeof emailModuleOptionsSchema>;
export type emailTemplateConfig = z.infer<typeof emailTemplateConfigSchema>;
export type emailConfigOptions = z.infer<typeof emailConfigOptionsSchema>;
export type configNode = z.infer<typeof configNodeSchema>;
export type configRegistry = z.infer<typeof configRegistrySchema>;
export type customBrandingData = z.infer<typeof customBrandingDataSchema>;

