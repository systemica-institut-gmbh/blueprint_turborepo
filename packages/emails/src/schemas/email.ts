import { z } from "zod";
import {
  nonEmptyString,
  optionalNonEmptyString,
  trimmedString,
} from "@repo/validation/zod/string";
import { optionalUrl } from "@repo/validation/zod/url";
import { email } from "@repo/validation/zod/email";
import { integer, positiveInteger } from "@repo/validation/zod/number";
import { optionalBool } from "@repo/validation/zod/boolean";
import { getEmailConfig } from "../configs/email";
import { asNonEmptyArray } from "@repo/validation/zod/array";

// helper
const emailOrList = z.union([email, asNonEmptyArray(email)]);

// SMTP
export const smtpConfigSchema = z
  .object({
    host: optionalNonEmptyString.default("stalwart.rrfo.de"),
    port: positiveInteger.default(465).optional(),
    user: email,
    password: nonEmptyString,
  })
  .strict();

// IMAP
export const imapConfigSchema = z
  .object({
    host: nonEmptyString.default("stalwart.rrfo.de"),
    port: positiveInteger.default(993),
    user: email,
    password: nonEmptyString,
  })
  .strict();

// From and sender alias
export const senderConfigSchema = z
  .object({
    from: email,
    alias: optionalNonEmptyString.refine(
      (v) => v === undefined || !/[\r\n]/.test(v),
      "Alias must be a single line",
    ),
  })
  .strict();

export const recipientConfigSchema = z
  .object({
    to: emailOrList.optional(),
    cc: emailOrList.optional(),
    bcc: emailOrList.optional(),
  })
  .strict()
  .refine(
    ({ to, cc, bcc }) => {
      const has = (v: unknown) =>
        !!v &&
        (!Array.isArray(v) || v.length > 0) &&
        (typeof v !== "string" || v.trim().length > 0);
      return has(to) || has(cc) || has(bcc);
    },
    { message: "Specify at least one recipient in to, cc, or bcc." },
  );

// Attachments
const attachmentSchema = z
  .object({
    filename: optionalNonEmptyString,

    // XOR - provide raw content OR path
    content: z.union([nonEmptyString, z.instanceof(Uint8Array)]).optional(), // Buffer/Uint8Array or base64/string
    path: z.union([optionalNonEmptyString, optionalUrl]).optional(), // file path or URL

    // Size in bytes; required when we cannot derive (path or string content)
    sizeBytes: positiveInteger.optional(),

    // Hints/metadata
    contentType: optionalNonEmptyString.refine(
      (v) => v === undefined || /^[\w!#$&^.+-]+\/[\w!#$&^.+-]+$/.test(v),
      "Invalid contentType (expected type/subtype)",
    ),
    encoding: z
      .enum(["base64", "hex", "binary", "utf8", "utf-8", "ascii", "latin1"])
      .optional(),
    cid: optionalNonEmptyString,
    contentDisposition: z.enum(["inline", "attachment"]).optional(),
  })
  .strict()
  .superRefine((a, ctx) => {
    const hasContent = a.content !== undefined;
    const hasPath = a.path !== undefined && a.path !== null;

    // XOR: exactly one of content or path
    if ((hasContent && hasPath) || (!hasContent && !hasPath)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Attachment requires exactly one of: content OR path.",
        path: ["content"],
      });
    }

    // If CID is present, disposition must be inline
    if (a.cid && a.contentDisposition && a.contentDisposition !== "inline") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "cid requires contentDisposition to be 'inline'.",
        path: ["contentDisposition"],
      });
    }

    // If explicit attachment, require a filename
    if (a.contentDisposition === "attachment" && !a.filename) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Attachments with disposition 'attachment' must include filename.",
        path: ["filename"],
      });
    }

    // We can only derive size for Uint8Array. For path or string content, require sizeBytes.
    const contentIsString = typeof a.content === "string";

    if ((hasPath || contentIsString) && !a.sizeBytes) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide sizeBytes when using a path or string content.",
        path: ["sizeBytes"],
      });
    }

    if (
      a.content &&
      a.content instanceof Uint8Array &&
      a.sizeBytes !== undefined &&
      a.sizeBytes !== a.content.byteLength
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "sizeBytes must match content.byteLength for binary content.",
        path: ["sizeBytes"],
      });
    }
  });

// Address-like unions (string or { name, address } or arrays)
const addressUnion = z.union([
  email,
  z.object({ name: optionalNonEmptyString, address: email }).strict(),
]);

const addressesUnion = z.union([addressUnion, z.array(addressUnion).min(1)]);

export type EmailAddress = z.infer<typeof addressUnion>;
export type EmailAddresses = z.infer<typeof addressesUnion>;

// Optional envelope (bounce and RCPT control)
const envelopeSchema = z
  .object({
    from: email.optional(), // MAIL FROM (bounce)
    to: z.union([email, asNonEmptyArray(email)]).optional(), // RCPT TO override
  })
  .strict();

// Sending payload
const reservedHeaderNames = new Set([
  "from",
  "to",
  "cc",
  "bcc",
  "subject",
  "date",
  "message-id",
  "reply-to",
  "content-type",
  "mime-version",
  "received",
]);

export const sendEmailSchema = z
  .object({
    to: addressesUnion,
    cc: addressesUnion.optional(), // single or array
    bcc: addressesUnion.optional(),
    // optional and multi-entry
    replyTo: addressesUnion.optional(),
    from: email.optional(),
    fromAlias: optionalNonEmptyString.refine(
      (v) => v === undefined || !/[\r\n]/.test(v),
      "fromAlias must be a single line",
    ),
    subject: nonEmptyString.refine(
      (v) => !/[\r\n]/.test(v),
      "Subject must be a single line",
    ),
    html: optionalNonEmptyString,
    text: optionalNonEmptyString,
    headers: z
      .record(
        trimmedString.refine(
          (v) => !/[\r\n]/.test(v),
          "Header values must be single-line",
        ),
        z.any(),
      )
      .optional(),
    attachments: z
      .array(attachmentSchema)
      .refine((arr) => arr.length <= 50, "Maximum 50 attachments allowed")
      .optional(),
    ics: optionalNonEmptyString.refine(
      (v) =>
        v === undefined ||
        (v.startsWith("BEGIN:VCALENDAR") && v.includes("END:VCALENDAR")),
      { message: "ICS must contain a VCALENDAR block" },
    ),
    messageIdSeed: optionalNonEmptyString.refine(
      (v) => v === undefined || /^[A-Za-z0-9._%+-]+$/.test(v),
      "messageIdSeed must be a simple token",
    ),
    envelope: envelopeSchema.optional(),
  })
  .strict()
  .refine((v) => !!v.html || !!v.text, {
    message: "Provide either html or text content (or both).",
    path: ["html"],
  })
  .superRefine((v, ctx) => {
    // headers: disallow reserved field names
    if (v.headers) {
      for (const key of Object.keys(v.headers)) {
        const k = key.toLowerCase();
        if (reservedHeaderNames.has(k)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Header '${key}' is managed by the sender and cannot be overridden.`,
            path: ["headers", key],
          });
        }
      }
    }

    // attachments: enforce unique cid when present and total size cap
    if (v.attachments) {
      const seen = new Set<string>();
      let total = 0;

      for (let i = 0; i < v.attachments.length; i++) {
        const att = v.attachments[i];
        if (!att) continue;

        // unique cid
        const cid = att.cid?.trim();
        if (cid) {
          if (seen.has(cid)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: `Duplicate cid '${cid}' in attachments.`,
              path: ["attachments", i, "cid"],
            });
          } else {
            seen.add(cid);
          }
        }

        // size accumulation
        if (att.content instanceof Uint8Array) {
          total += att.content.byteLength;
        } else if (typeof att.sizeBytes === "number") {
          total += att.sizeBytes;
        }
      }

      const config = getEmailConfig();
      if (total > config.MAX_TOTAL_ATTACHMENTS_BYTES) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Total attachments size exceeds 20 MB (got ${(total / (1024 * 1024)).toFixed(2)} MB).`,
          path: ["attachments"],
        });
      }
    }

    // total recipients cap across to + cc + bcc (replyTo not counted)
    const flatten = (val: unknown): EmailAddress[] => {
      if (!val) return [];
      if (Array.isArray(val)) return val;
      return [val as EmailAddress];
    };
    const countAddr = (arr: EmailAddress[]): number => arr.length;
    const totalRecipients =
      countAddr(flatten(v.to)) +
      countAddr(flatten(v.cc)) +
      countAddr(flatten(v.bcc));

    const config = getEmailConfig();
    if (totalRecipients > config.MAX_TOTAL_RECIPIENTS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Total recipients (to+cc+bcc) exceeds ${config.MAX_TOTAL_RECIPIENTS} (got ${totalRecipients}).`,
        path: ["to"],
      });
    }

    // optional sanity: if envelope.to is provided, ensure it's not empty
    if (v.envelope?.to !== undefined) {
      const e = v.envelope.to;
      if (
        (Array.isArray(e) && e.length === 0) ||
        (typeof e === "string" && e.trim().length === 0)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Envelope 'to' must not be empty when provided.",
          path: ["envelope", "to"],
        });
      }
    }
  });

// Nodemailer transport config
export const createTransporterSchema = z
  .object({
    // security (enforced)
    secure: z.literal(true).default(true).optional(),
    requireTLS: z.literal(true).default(true).optional(),
    rejectUnauthorized: z.literal(true).default(true).optional(),

    // pooling / throughput (optional)
    pool: optionalBool,
    maxConnections: positiveInteger.optional(),
    maxMessages: positiveInteger.optional(),
    rateDelta: positiveInteger.optional(),
    rateLimit: positiveInteger.optional(),

    // timeouts (defaults)
    connectionTimeout: positiveInteger.default(10_000).optional(),
    greetingTimeout: positiveInteger.default(10_000).optional(),
    socketTimeout: positiveInteger.default(30_000).optional(),
    dnsTimeout: positiveInteger.default(10_000).optional(),

    // TLS details
    tlsMinVersion: z.enum(["TLSv1.2", "TLSv1.3"]).default("TLSv1.2").optional(),
    servername: optionalNonEmptyString,

    // miscellaneous
    messageIdDomain: optionalNonEmptyString,

    // debug
    debug: optionalBool,

    htmlToTextOptions: z
      .object({
        wordwrap: z.union([integer, z.literal(false), z.null()]).optional(),
        preserveNewlines: optionalBool,
        selectors: z
          .array(
            z
              .object({
                selector: trimmedString,
                format: trimmedString,
              })
              .strict(),
          )
          .optional(),
      })
      .strict()
      .optional(),
  })
  .catchall(z.any())
  .strict();

export type smtpConfig = z.infer<typeof smtpConfigSchema>;
export type imapConfig = z.infer<typeof imapConfigSchema>;
export type senderConfig = z.infer<typeof senderConfigSchema>;
export type recipientConfig = z.infer<typeof recipientConfigSchema>;
export type sendEmail = z.infer<typeof sendEmailSchema>;
export type createTransporter = z.infer<typeof createTransporterSchema>;
