import { z } from "zod";

import { date, dateStrict } from "./date";

// U for user, C for client
export const cipherKind = z.enum(["U", "C"]);
export type CipherKind = z.infer<typeof cipherKind>;

// canonical regex: [A-Z]{2}[DD][MM][YY][UC][XXX?]
export const CIPHER_RE =
  /^(?<ini>[A-Z]{2})(?<dd>\d{2})(?<mm>\d{2})(?<yy>\d{2})(?<kind>[UC])(?<idx>\d{3})?$/;

type CipherMatchGroups = {
  ini: string;
  dd: string;
  mm: string;
  yy: string;
  kind: string;
  idx?: string;
};

// DDMMYY from ISO YYYY-MM-DD
function ddmmyyFromIso(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/)!;
  const [, y, mo, d] = m;
  const yy = String(Number(y) % 100).padStart(2, "0");
  return `${d}${mo}${yy}`;
}

// diacritics and ligatures to ASCII letters
function firstLatinLetter(s: string): string {
  if (!s) return "";
  const t = s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // drop combining marks (ä→a, ö→o, ü→u, Å→A, Ç→C…)
    .replace(/[ßẞ]/g, "SS") // German Eszett (both cases)
    .replace(/Æ|Ǽ/g, "AE")
    .replace(/æ|ǽ/g, "ae") // ligatures
    .replace(/Œ/g, "OE")
    .replace(/œ/g, "oe")
    .replace(/Ĳ/g, "IJ")
    .replace(/ĳ/g, "ij"); // Dutch IJ

  const m = t.match(/[A-Za-z]/);
  return m ? m[0].toUpperCase() : "";
}

// generator: LN first, then FN, then DDMMYY, then kind
export function makeCipherIso(opts: {
  kind: CipherKind;
  firstName: string;
  lastName: string;
  birthIso: string; // must be YYYY-MM-DD
}): string {
  const iso = dateStrict.parse(opts.birthIso); // validates ISO
  const ln = firstLatinLetter(opts.lastName);
  const fn = firstLatinLetter(opts.firstName);
  if (!ln || !fn) throw new Error("Missing initials from names.");
  return `${ln}${fn}${ddmmyyFromIso(iso)}${opts.kind}`;
}

// append index must be between 1 and 999, zero-padded to 3 digits
export function appendIndex(base: string, index?: number): string {
  if (index == null) return base;
  if (!Number.isInteger(index) || index < 1 || index > 999)
    throw new Error("Index must be an integer between 1 and 999.");
  return `${base}${String(index).padStart(3, "0")}`;
}

// convenience
export function makeCipherWithIndexIso(
  opts: Parameters<typeof makeCipherIso>[0] & { index?: number },
) {
  return appendIndex(makeCipherIso(opts), opts.index);
}

// schema: [A-Z]{2}[0-9]{6}[UC][XXX?], idx = 001–999 if present
export const cipher = z
  .string()
  .trim()
  .transform((s) => s.toUpperCase())
  .superRefine((val, ctx) => {
    const m = val.match(CIPHER_RE);
    if (!m || !m.groups) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invalid cipher format",
      });
      return;
    }
    const { dd, mm, yy, idx } = m.groups as CipherMatchGroups;

    // reconstruct ISO from DDMMYY with pivot 50 (00–49 => 2000–2049, 50–99 => 1950–1999)
    const fullYear = (Number(yy) < 50 ? 2000 : 1900) + Number(yy);
    const iso = `${fullYear}-${mm}-${dd}`;
    try {
      // validate calendar date strictly
      date.parse(iso);
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invalid date in cipher",
      });
    }

    if (idx != null) {
      if (!/^\d{3}$/.test(idx) || idx === "000") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Index must be 001–999",
        });
      }
    }
  });

// parse into parts
export function parseCipher(s: string) {
  const val = cipher.parse(s);
  const m = val.match(CIPHER_RE)!;
  const { ini, dd, mm, yy, kind, idx } = m.groups as CipherMatchGroups;
  const fullYear = (Number(yy) < 50 ? 2000 : 1900) + Number(yy);
  return {
    initials: ini as string, // LN then FN
    kind: kind as CipherKind, // 'U' | 'C'
    birthIso: `${fullYear}-${mm}-${dd}`, // YYYY-MM-DD
    birthDmy: `${dd}.${mm}.${fullYear}`,
    serial: idx ?? undefined, // "001" | undefined
    index: idx ? Number(idx) : undefined, // 1..999 | undefined
  };
}

// helper to find next free index (001..999) for a given base without index
export function nextAvailableIndex(
  baseWithoutIndex: string,
  taken: Iterable<string>,
): number {
  const set = new Set(Array.from(taken, (x) => x.toUpperCase()));
  for (let i = 1; i <= 999; i++) {
    const serial = String(i).padStart(3, "0");
    const candidate = `${baseWithoutIndex}${serial}`;
    if (!set.has(candidate)) return i;
  }
  throw new Error("No free index available up to 999.");
}

// brand (safer typing)
export type CipherId = string & { readonly __brand: "CipherId" };
export const cipherId = cipher.transform((s) => s as CipherId);
