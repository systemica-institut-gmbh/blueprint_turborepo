import { z } from "zod";

import { dateStrict } from "./date"; // your ISO 'YYYY-MM-DD' schema

const ABBR_RE = /^[A-Z]{2,3}$/;
export type DocumentId = string & { readonly __brand: "DocumentId" };

// canonical regex: DOC(2–3) + PLAT(2–3) + YYYYMMDD + XXX
export const DOCUMENT_ID_RE =
  /^(?<doc>[A-Z]{2,3})(?<plat>[A-Z]{2,3})(?<date>\d{8})(?<serial>\d{3})$/;

type DocumentIdMatchGroups = {
  doc: string;
  plat: string;
  date: string;
  serial: string;
};

// YYYYMMDD from ISO
function yyyymmddFromIso(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/)!;
  return `${m[1]}${m[2]}${m[3]}`;
}

// generate id based on (DOC+PLAT+YYYYMMDD+IDX)
export function makeDocumentId(opts: {
  documentAbbr: string; // 2–3 letters, e.g. "RE"
  platformAbbr: string; // 2–3 letters, e.g. "SYS"
  dateIso: string; // "YYYY-MM-DD"
  index: number; // 1..999
}): DocumentId {
  const doc = String(opts.documentAbbr).trim().toUpperCase();
  const plat = String(opts.platformAbbr).trim().toUpperCase();
  if (!ABBR_RE.test(doc))
    throw new Error("documentAbbr must be 2–3 uppercase letters");
  if (!ABBR_RE.test(plat))
    throw new Error("platformAbbr must be 2–3 uppercase letters");

  const iso = dateStrict.parse(opts.dateIso); // validates ISO date
  const idx = opts.index;
  if (!Number.isInteger(idx) || idx < 1 || idx > 999) {
    throw new Error("index must be 1..999");
  }
  const serial = String(idx).padStart(3, "0");
  return `${doc}${plat}${yyyymmddFromIso(iso)}${serial}` as DocumentId;
}

// validation & normalization
export const documentId = z
  .string()
  .trim()
  .transform((s) => s.toUpperCase())
  .superRefine((val, ctx) => {
    const m = val.match(DOCUMENT_ID_RE);
    if (!m || !m.groups) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invalid document ID format",
      });
      return;
    }
    const { doc, plat, date, serial } = m.groups as DocumentIdMatchGroups;

    if (!ABBR_RE.test(doc)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "documentAbbr must be 2–3 letters",
      });
    }
    if (!ABBR_RE.test(plat)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "platformAbbr must be 2–3 letters",
      });
    }

    // validate date by reconstructing ISO
    const iso = `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`;
    try {
      dateStrict.parse(iso);
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invalid date component",
      });
    }

    // serial must be 001..999
    if (serial === "000") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Serial must be 001–999",
      });
    }
  })
  .transform((s) => s as DocumentId);

// helpers for parsing
export function parseDocumentId(id: string) {
  const normalized = documentId.parse(id);
  const m = normalized.match(DOCUMENT_ID_RE)!;
  const { doc, plat, date, serial } = m.groups as DocumentIdMatchGroups;
  return {
    documentAbbr: doc,
    platformAbbr: plat,
    dateIso: `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`,
    serial, // "001"
    index: Number(serial), // 1..999
  };
}

// base use
export function makeDocumentBase(
  documentAbbr: string,
  platformAbbr: string,
  dateIso: string,
): string {
  const doc = documentAbbr.trim().toUpperCase();
  const plat = platformAbbr.trim().toUpperCase();
  if (!ABBR_RE.test(doc) || !ABBR_RE.test(plat))
    throw new Error("abbr must be 2–3 uppercase letters");
  const iso = dateStrict.parse(dateIso);
  return `${doc}${plat}${yyyymmddFromIso(iso)}`;
}

// find next free index/serial
export function nextAvailableSerial(
  baseWithoutSerial: string,
  taken: Iterable<string>,
): string {
  const set = new Set(Array.from(taken, (x) => x.toUpperCase()));
  for (let i = 1; i <= 999; i++) {
    const serial = String(i).padStart(3, "0");
    const candidate = `${baseWithoutSerial}${serial}`;
    if (!set.has(candidate)) return serial;
  }
  throw new Error("No free serial up to 999.");
}
