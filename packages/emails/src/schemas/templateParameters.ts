import { z } from "zod";
import {
  nonEmptyString,
  optionalNonEmptyString,
} from "@repo/validation/zod/string";
import { optionalUrl } from "@repo/validation/zod/url";
import { optionalEmail } from "@repo/validation/zod/email";
import { optionalPhone } from "@repo/validation/zod/phone";
import { integer } from "@repo/validation/zod/number";

// helper
const optionalInteger = integer.optional();

// Header (logo)
export const logoSchema = z
  .object({
    logo: z
      .object({
        url: optionalUrl,
        alt: optionalNonEmptyString,
        width: optionalInteger,
        height: optionalInteger,
      })
      .partial()
      .optional(),
    colors: z
      .object({
        primary: optionalNonEmptyString,
        secondary: optionalNonEmptyString,
        background: optionalNonEmptyString,
        text: optionalNonEmptyString,
      })
      .partial()
      .optional(),
    css: z.record(z.string(), z.string()).default({}).optional(),
  })
  .strict();

export type logo = z.infer<typeof logoSchema>;

// Salutation (recipient): "Hallo {{Vorname}} {{Nachname}}"
export const salutationSchema = z
  .object({
    firstname: optionalNonEmptyString,
    surname: optionalNonEmptyString,
  })
  .strict()
  .superRefine((v, ctx) => {
    const hasFirst = !!v.firstname && v.firstname.trim().length > 0;
    const hasLast = !!v.surname && v.surname.trim().length > 0;
    if (!hasFirst || !hasLast) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide firstname and surname for salutation.",
        path: ["firstname"],
      });
    }
  });
export type salutation = z.infer<typeof salutationSchema>;

// Signoff (sender): "Freundliche Grüße<br>{{company}}" OR "Freundliche Grüße<br>{{firstname}} {{surname}}"
export const signoffSchema = z
  .object({
    company: optionalNonEmptyString,
    firstname: optionalNonEmptyString,
    surname: optionalNonEmptyString,
  })
  .strict()
  .superRefine((v, ctx) => {
    const hasCompany = !!v.company && v.company.trim().length > 0;
    const hasName =
      !!v.firstname &&
      v.firstname.trim().length > 0 &&
      !!v.surname &&
      v.surname.trim().length > 0;
    if (!hasCompany && !hasName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Provide either company or both firstname and surname for signoff.",
        path: ["company"],
      });
    }
  });
export type signoff = z.infer<typeof signoffSchema>;

/**
 * Footer (sender block):
 * {{company}} OR {{firstname}} {{surname}}
 * {{streetAddress}}
 * {{postalCode}} {{city}}
 * {{vatId}}
 *
 * Telefon: {{phone}}
 * Email: {{email}}
 * Internet: {{website}}
 */
export const footerSchema = z
  .object({
    company: optionalNonEmptyString,
    firstname: optionalNonEmptyString,
    surname: optionalNonEmptyString,
    streetAddress: nonEmptyString,
    postalCode: nonEmptyString,
    city: nonEmptyString,
    vatId: optionalNonEmptyString,
    phone: optionalPhone,
    email: optionalEmail,
    website: optionalUrl,
  })
  .strict()
  .superRefine((v, ctx) => {
    const hasCompany = !!v.company && v.company?.trim().length > 0;
    const hasName =
      !!v.firstname &&
      v.firstname.trim().length > 0 &&
      !!v.surname &&
      v.surname.trim().length > 0;
    if (!hasCompany && !hasName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Provide either company or both firstname and surname for footer.",
        path: ["company"],
      });
    }
  });
export type footer = z.infer<typeof footerSchema>;

export const templateContentSchema = z.record(z.string(), z.any());

export const emailTemplateSchema = z
  .object({
    logo: logoSchema.optional(),
    salutation: z.preprocess(
      (val) => {
        // If it's an object, validate it with salutationSchema first
        if (typeof val === 'object' && val !== null) {
          const result = salutationSchema.safeParse(val);
          if (!result.success) {
            // Re-throw the original salutationSchema error
            throw result.error;
          }
        }
        return val;
      },
      z.union([salutationSchema, optionalNonEmptyString])
    ),
    body: z.union([templateContentSchema, nonEmptyString]),
    signoff: z.preprocess(
      (val) => {
        // If it's an object, validate it with signoffSchema first
        if (typeof val === 'object' && val !== null) {
          const result = signoffSchema.safeParse(val);
          if (!result.success) {
            // Re-throw the original signoffSchema error
            throw result.error;
          }
        }
        return val;
      },
      z.union([signoffSchema, optionalNonEmptyString])
    ),
    footer: z.preprocess(
      (val) => {
        // If it's an object, validate it with footerSchema first
        if (typeof val === 'object' && val !== null) {
          const result = footerSchema.safeParse(val);
          if (!result.success) {
            // Re-throw the original footerSchema error
            throw result.error;
          }
        }
        return val;
      },
      z.union([footerSchema, optionalNonEmptyString])
    ),
  })
  .strict(); // Back to strict mode

export type emailTemplate = z.infer<typeof emailTemplateSchema>;
