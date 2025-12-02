import { electronicFormatIBAN, isValidIBAN } from "ibantools";
import { z } from "zod";

// BIC pattern: 4 letters bank + 2 letters country + 2 alnum location + optional 3 alnum branch
const BIC_RE = /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/;

const normalizeBic = (s: string) =>
  s.normalize("NFKC").trim().replace(/\s+/g, "").toUpperCase();

// IBAN: normalize + checksum validate (no country whitelist)
export const iban = z
  .string()
  .trim()
  .transform((s) => electronicFormatIBAN(s ?? ""))
  .refine((val) => isValidIBAN(val ?? ""), {
    message: "Invalid IBAN (format/checksum).",
  });

// BIC: uppercase, 8 or 11 characters
export const bic = z
  .string()
  .transform(normalizeBic)
  .refine((s) => BIC_RE.test(s), {
    message: "Invalid BIC (8 or 11 characters).",
  });

// Bank transfer block
// - BIC optional by default
// - If BIC is present, its country must match IBAN country
export const bankTransfer = (opts?: { requireBic?: boolean }) => {
  // In our domain, if an IBAN is present, BIC must be present and valid.
  const requireBic = opts?.requireBic ?? true;

  return z
    .object({
      bank: z.string().trim().min(2, "Bank name is required."),
      iban,
      bic: requireBic ? bic : bic.optional(),
    })
    .strict()
    .superRefine((v, ctx) => {
      if (!v.bic) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["bic"],
          message: "BIC is required when IBAN is provided.",
        });
        return;
      }
      const ibanCC = v.iban?.slice(0, 2).toUpperCase();
      const bicCC = v.bic.slice(4, 6).toUpperCase();
      if (ibanCC !== bicCC) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["bic"],
          message: "BIC country must match IBAN country.",
        });
      }
    });
};

// Formatting for output: "DE21 1234 5678 9012 3456 78"
export const formatIBAN = (s: string, sep = " ") => {
  const e = electronicFormatIBAN(s ?? "");
  if (!e) return "";
  return e.match(/.{1,4}/g)?.join(sep) ?? e;
};
