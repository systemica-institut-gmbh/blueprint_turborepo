import { z } from "zod";
import { dateStrict } from "./date"; 

// U for user, C for client
export const cipherKind = z.enum(["U", "C"]);
export type CipherKind = z.infer<typeof cipherKind>;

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
  let t = s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")     // drop combining marks (ä→a, ö→o, ü→u, Å→A, Ç→C…)
    .replace(/[ßẞ]/g, "SS")              // German Eszett (both cases)
    .replace(/Æ|Ǽ/g, "AE").replace(/æ|ǽ/g, "ae") // ligatures (belt & suspenders)
    .replace(/Œ/g, "OE").replace(/œ/g, "oe")
    .replace(/Ĳ/g, "IJ").replace(/ĳ/g, "ij");    // Dutch IJ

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

// append index must be between 1 and 1000
export function appendIndex(base: string, index?: number): string {
  if (index == null) return base;
  if (!Number.isInteger(index) || index < 1 || index > 1000)
    throw new Error("Index must be an integer between 1 and 1000.");
  return `${base}${index}`;
}

// convenience
export function makeCipherWithIndexIso(opts: Parameters<typeof makeCipherIso>[0] & { index?: number }) {
  return appendIndex(makeCipherIso(opts), opts.index);
}

// schema: [A-Z]{2}[0-9]{6}[UC][index?], index 1..1000
export const cipher = z
  .string()
  .trim()
  .transform((s) => s.toUpperCase())
  .superRefine((val, ctx) => {
    const re = /^(?<ini>[A-Z]{2})(?<dd>\d{2})(?<mm>\d{2})(?<yy>\d{2})(?<kind>[UC])(?<idx>\d{1,4})?$/;
    const m = val.match(re);
    if (!m || !m.groups) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Invalid cipher format" });
      return;
    }
    const { ini, dd, mm, yy, kind, idx } = m.groups as any;

    // initials already checked by regex; kind must be U or C
    void ini; void kind;

    // reconstruct ISO from DDMMYY with pivot 50 (00–49 => 2000–2049, 50–99 => 1950–1999)
    const fullYear = (Number(yy) < 50 ? 2000 : 1900) + Number(yy);
    const iso = `${fullYear}-${mm}-${dd}`;
    try { dateStrict.parse(iso); } catch {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Invalid date in cipher" });
    }

    if (idx != null) {
      const n = Number(idx);
      if (!/^\d+$/.test(idx) || n < 1 || n > 1000) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Index must be 1–1000" });
      }
    }
  });

// parse into parts
export function parseCipher(s: string) {
  const val = cipher.parse(s);
  const m = val.match(/^(?<ini>[A-Z]{2})(?<dd>\d{2})(?<mm>\d{2})(?<yy>\d{2})(?<kind>[UC])(?<idx>\d{1,4})?$/)!;
  const { ini, dd, mm, yy, kind, idx } = m.groups as any;
  const fullYear = (Number(yy) < 50 ? 2000 : 1900) + Number(yy);
  return {
    initials: ini as string,              // LN then FN
    kind: kind as CipherKind,             // 'U' | 'C'
    birthIso: `${fullYear}-${mm}-${dd}`,  // YYYY-MM-DD
    birthDmy: `${dd}.${mm}.${fullYear}`,
    index: idx ? Number(idx) : undefined,
  };
}

// helper to find next free index (1..1000) for a given base without index
export function nextAvailableIndex(baseWithoutIndex: string, taken: Iterable<string>): number {
  const set = new Set(Array.from(taken, (x) => x.toUpperCase()));
  for (let i = 1; i <= 1000; i++) {
    const candidate = `${baseWithoutIndex}${i}`;
    if (!set.has(candidate)) return i;
  }
  throw new Error("No free index available up to 1000.");
}
