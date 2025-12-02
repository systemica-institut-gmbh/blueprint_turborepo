import { z } from "zod";

// Accept 'YYYY-MM-DD' or 'DD.MM.YYYY'; output ISO 'YYYY-MM-DD' and reject impossible dates
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
const DMY_RE = /^(\d{2})\.(\d{2})\.(\d{4})$/;

function toIsoStrict(input: string): string {
  const s = String(input).trim();
  let y: number, m: number, d: number;

  if (ISO_RE.test(s)) {
    const [, yy, mm, dd] = s.match(/^(\d{4})-(\d{2})-(\d{2})$/)!;
    y = Number(yy);
    m = Number(mm);
    d = Number(dd);
  } else {
    const mmatch = s.match(DMY_RE);
    if (!mmatch) throw new Error("Use 'YYYY-MM-DD' or 'DD.MM.YYYY'.");
    const [, dd, mm, yyyy] = mmatch;
    d = Number(dd);
    m = Number(mm);
    y = Number(yyyy);
  }

  if (y < 1 || m < 1 || m > 12 || d < 1 || d > 31)
    throw new Error("Invalid calendar date.");

  const dt = new Date(Date.UTC(y, m - 1, d));
  const valid =
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d;

  if (!valid) throw new Error("Invalid calendar date.");

  const mm = String(m).padStart(2, "0");
  const dd = String(d).padStart(2, "0");
  return `${y}-${mm}-${dd}`;
}

export function formatIsoToDmy(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) throw new Error("Invalid ISO date");
  const [, y, mo, d] = m;
  return `${d}.${mo}.${y}`;
}

export const TZ = "Europe/Berlin";

export function todayIso(tz = TZ, now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const y = parts.find((p) => p.type === "year")!.value;
  const m = parts.find((p) => p.type === "month")!.value;
  const d = parts.find((p) => p.type === "day")!.value;
  return `${y}-${m}-${d}`;
}

export function addDays(iso: string, days: number): string {
  const [, y, m, d] = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/)!;
  const dt = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  dt.setUTCDate(dt.getUTCDate() + days);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function addYears(iso: string, years: number): string {
  const [, y, m, d] = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/)!;
  const dt = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  dt.setUTCFullYear(dt.getUTCFullYear() + years);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

// Canonical ISO date
export const date = z
  .string()
  .trim()
  .superRefine((s, ctx) => {
    try {
      toIsoStrict(s);
    } catch (e: unknown) {
      const message =
        e instanceof Error && e.message ? e.message : "Invalid date";
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message,
      });
    }
  })
  .transform((s) => toIsoStrict(s));

// Optional canonical ISO date
export const optionalDate = z
  .string()
  .trim()
  .transform((s) => (s === "" ? undefined : s))
  .optional()
  .pipe(date.optional());

// Strict ISO-only (no DMY)
export const dateStrict = z.string().trim().regex(ISO_RE, "Use YYYY-MM-DD");

// Range with start <= end (both ISO)
export const dateRange = z
  .object({ startDate: date, endDate: date })
  .superRefine((v, ctx) => {
    if (v.startDate > v.endDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endDate"],
        message: "endDate must be on or after startDate.",
      });
    }
  });

// Display-prepped variants
export const dateDmy = date.transform((iso) => formatIsoToDmy(iso));
export const optionalDateDmy = optionalDate.transform((iso) =>
  iso ? formatIsoToDmy(iso) : iso,
);

// Constraint factories

export const notPast = () =>
  date.superRefine((iso, ctx) => {
    const t = todayIso();
    if (iso < t)
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Date must be today or later.",
      });
  });

export const notFuture = () =>
  date.superRefine((iso, ctx) => {
    const t = todayIso();
    if (iso > t)
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Date cannot be in the future.",
      });
  });

export const min = (
  refIso: string,
  msg = `Date must be on or after ${formatIsoToDmy(refIso)}.`,
) =>
  date.superRefine((iso, ctx) => {
    if (iso < refIso)
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
  });

export const max = (
  refIso: string,
  msg = `Date must be on or before ${formatIsoToDmy(refIso)}.`,
) =>
  date.superRefine((iso, ctx) => {
    if (iso > refIso)
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
  });

export const ageAtLeast = (years: number) =>
  date.superRefine((dobIso, ctx) => {
    const thresh = addYears(todayIso(), -years);
    if (dobIso > thresh) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Must be at least ${years} years old.`,
      });
    }
  });

export const ageAtMost = (years: number) =>
  date.superRefine((dobIso, ctx) => {
    const thresh = addYears(todayIso(), -years);
    if (dobIso < thresh) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Must be at most ${years} years old.`,
      });
    }
  });

export const ageBetween = (minY: number, maxY: number) =>
  date.superRefine((dobIso, ctx) => {
    const minThresh = addYears(todayIso(), -maxY);
    const maxThresh = addYears(todayIso(), -minY);
    if (dobIso < minThresh || dobIso > maxThresh) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Age must be between ${minY} and ${maxY} years.`,
      });
    }
  });

export const withinDaysFromToday = (opts: { min?: number; max?: number }) =>
  date.superRefine((iso, ctx) => {
    const t = todayIso();
    if (opts.min != null) {
      const from = addDays(t, opts.min);
      if (iso < from) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Date must be on or after ${formatIsoToDmy(from)}.`,
        });
      }
    }
    if (opts.max != null) {
      const to = addDays(t, opts.max);
      if (iso > to) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Date must be on or before ${formatIsoToDmy(to)}.`,
        });
      }
    }
  });
