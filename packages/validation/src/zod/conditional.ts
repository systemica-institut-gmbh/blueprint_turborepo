import { z } from "zod";

export const requireAtLeastOne = <T extends z.ZodRawShape>(
  obj: z.ZodObject<T>,
  keys: (keyof T)[],
  msg = "Provide at least one of: " + keys.join(", "),
) =>
  obj.superRefine((v: z.infer<typeof obj>, ctx) => {
    const record = v as Record<string, unknown>;
    const ok = keys.some((k) => {
      const value = record[k as string];
      return value != null && String(value).trim() !== "";
    });
    if (!ok) ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
  });

export const requireExactlyOne = <T extends z.ZodRawShape>(
  obj: z.ZodObject<T>,
  keys: (keyof T)[],
  msg = "Provide exactly one of: " + keys.join(", "),
) =>
  obj.superRefine((v: z.infer<typeof obj>, ctx) => {
    const record = v as Record<string, unknown>;
    const count = keys.reduce(
      (n: number, k) => (record[k as string] != null ? n + 1 : n),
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
  obj.superRefine((v: z.infer<typeof obj>, ctx) => {
    const record = v as Record<string, unknown>;
    const present = keys.map((k) => record[k as string] != null);
    if (present.some(Boolean) && !present.every(Boolean)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg });
    }
  });
