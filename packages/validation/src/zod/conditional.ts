import { z } from "zod";

export const requireAtLeastOne = <T extends z.ZodRawShape>(
  obj: z.ZodObject<T>,
  keys: (keyof T)[],
  msg = "Provide at least one of: " + keys.join(", "),
) =>
  obj.superRefine((v: any, ctx) => {
    const ok = keys.some(
      (k) => v?.[k as string] != null && String(v[k as string]).trim() !== "",
    );
    if (!ok) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
  });

export const requireExactlyOne = <T extends z.ZodRawShape>(
  obj: z.ZodObject<T>,
  keys: (keyof T)[],
  msg = "Provide exactly one of: " + keys.join(", "),
) =>
  obj.superRefine((v: any, ctx) => {
    const count = keys.reduce(
      (n: number, k) => (v?.[k as string] != null ? n + 1 : n),
      0,
    );
    if (count !== 1)
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
  });

export const requireTogether = <T extends z.ZodRawShape>(
  obj: z.ZodObject<T>,
  keys: (keyof T)[],
  msg = "Provide all or none of: " + keys.join(", "),
) =>
  obj.superRefine((v: any, ctx) => {
    const present = keys.map((k) => v?.[k as string] != null);
    if (present.some(Boolean) && !present.every(Boolean)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
    }
  });
