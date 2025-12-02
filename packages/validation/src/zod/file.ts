import { z } from "zod";

// FileApi MIME TYPES
export const FILEAPI_TO_MIME = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  jfif: "image/jpeg",
  pjpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  svg: "image/svg+xml",
  mp3: "audio/mpeg",
  mp4: "video/mp4",
  webm: "video/webm",
  zip: "application/zip",
} as const;

export type Ext = keyof typeof FILEAPI_TO_MIME;

// filetype defaults
export type FilePolicy = {
  allow?: Ext[]; // default allow
  allowSvg?: boolean; // default false, only utilized by the platform itself
  defaultMaxSizeMB?: number; // default 2 MB
  maxFiles?: number; // default 20 files
  totalMaxSizeMB?: number; // default 40 MB
  perExt?: Partial<Record<Ext, { maxSizeMB?: number; maxCount?: number }>>;

  // filename hardening
  maxNameLength?: number; // default 128
  blockHiddenDotFiles?: boolean; // default true (".something")
  blockPathChars?: boolean; // default true (/, \, :)
  blockControlChars?: boolean; // default true
  blockDoubleExtensions?: boolean; // default true (e.g. "x.pdf.exe")
};

const DEFAULT_ALLOW: Ext[] = [
  "jpg",
  "jpeg",
  "jfif",
  "pjpeg",
  "png",
  "webp",
  "avif",
  "pdf",
  "mp3",
  "mp4",
  "webm",
  "zip",
];

export const DEFAULT_POLICY: Required<Omit<FilePolicy, "allow" | "perExt">> & {
  allow: Ext[];
  perExt: NonNullable<FilePolicy["perExt"]>;
} = {
  allow: DEFAULT_ALLOW,
  allowSvg: false,
  defaultMaxSizeMB: 2,
  maxFiles: 20,
  totalMaxSizeMB: 40,
  perExt: {
    webp: { maxSizeMB: 2, maxCount: 20 },
    avif: { maxSizeMB: 2, maxCount: 20 },
    jpg: { maxSizeMB: 2 },
    jpeg: { maxSizeMB: 2 },
    png: { maxSizeMB: 2 },
    pdf: { maxSizeMB: 5, maxCount: 20 },
    zip: { maxSizeMB: 5, maxCount: 5 },
    mp4: { maxSizeMB: 150, maxCount: 5 },
    webm: { maxSizeMB: 150, maxCount: 5 },
    mp3: { maxSizeMB: 25, maxCount: 5 },
  },
  maxNameLength: 128,
  blockHiddenDotFiles: true,
  blockPathChars: true,
  blockControlChars: true,
  blockDoubleExtensions: true,
};

// helpers
const extOf = (name: string) => {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i + 1).toLowerCase() : "";
};

const resolvePolicy = (policy?: FilePolicy) => {
  const p = { ...DEFAULT_POLICY, ...(policy ?? {}) };
  const allow = (policy?.allow?.length ? policy.allow : p.allow).filter(
    (e) => p.allowSvg || e !== "svg",
  ) as Ext[];
  const exts = new Set<Ext>(allow);
  const mimes: Set<string> = new Set(allow.map((e) => FILEAPI_TO_MIME[e]));
  const totalMaxBytes = Math.round(p.totalMaxSizeMB * 1024 * 1024);
  return { ...p, exts, mimes, totalMaxBytes };
};

export function acceptFor(policy?: FilePolicy) {
  const { exts, mimes } = resolvePolicy(policy);
  const patterns = [
    ...Array.from(exts).map((e) => `.${e}`),
    ...Array.from(mimes),
  ];
  return Array.from(new Set(patterns)).join(",");
}

/**
 * Filename hardening
 */
function validateFilename(
  name: string,
  p: ReturnType<typeof resolvePolicy>,
  ctx: z.RefinementCtx,
) {
  if (!name) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Missing file name" });
    return;
  }
  if (name.length > p.maxNameLength) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `File name too long (>${p.maxNameLength})`,
    });
  }
  if (p.blockHiddenDotFiles && name.startsWith(".")) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Hidden dot-files are not allowed",
    });
  }
  if (p.blockPathChars && /[/\\:]/.test(name)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Illegal path characters in name",
    });
  }
  // eslint-disable-next-line no-control-regex -- Intentionally checking for control characters
  if (p.blockControlChars && /[\u0000-\u001F\u007F]/.test(name)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Control characters in name",
    });
  }
  if (p.blockDoubleExtensions) {
    // disallow dangerous trailing double extensions (e.g. ".pdf.exe")
    const parts = name.toLowerCase().split(".");
    if (parts.length >= 3) {
      const dangerous = new Set([
        "exe",
        "js",
        "bat",
        "cmd",
        "sh",
        "com",
        "scr",
        "cpl",
        "jar",
        "msi",
        "apk",
      ]);
      const last = parts.pop()!;
      if (dangerous.has(last)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Suspicious double extension",
        });
      }
    }
  }
}

/**
 * Core schema
 */
export function file(policy?: FilePolicy) {
  const p = resolvePolicy(policy);
  return z
    .custom<File>(
      (f): f is File => typeof File !== "undefined" && f instanceof File,
      { message: "Expected a File upload" },
    )
    .superRefine((f, ctx) => {
      const name = f.name || "";
      validateFilename(name, p, ctx);

      const ext = extOf(name) as Ext;
      if (!ext || !p.exts.has(ext)) {
        const wanted = Array.from(p.exts)
          .map((e) => `.${e}`)
          .sort()
          .join(", ");
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Unsupported file type. Allowed: ${wanted}`,
        });
        return;
      }

      if (f.size <= 0) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Empty file" });
        return;
      }

      const limitMB = p.perExt[ext]?.maxSizeMB ?? p.defaultMaxSizeMB;
      const maxBytes = Math.round(limitMB * 1024 * 1024);
      if (f.size > maxBytes) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `.${ext} too large (>${limitMB} MB)`,
        });
      }

      // accept if blank (some browsers), or matches expected map, or at least is among known allowed
      const mime = (f.type || "").toLowerCase();
      const expected = FILEAPI_TO_MIME[ext];
      const mimeOk = !mime || mime === expected || p.mimes.has(mime);
      if (!mimeOk) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `MIME mismatch for .${ext}`,
        });
      }
    });
}

export function files(policy?: FilePolicy) {
  const p = resolvePolicy(policy);
  const arr = z.array(file(policy)).min(1).max(p.maxFiles);
  return arr.superRefine((all, ctx) => {
    // total size cap
    const sum = all.reduce((n, f) => n + f.size, 0);
    if (sum > p.totalMaxBytes) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Total size exceeds ${p.totalMaxSizeMB} MB`,
      });
    }
    // per-ext counts
    const counts = new Map<Ext, number>();
    for (const f of all) {
      const ext = extOf(f.name) as Ext;
      counts.set(ext, (counts.get(ext) ?? 0) + 1);
    }
    for (const [ext, n] of counts) {
      const cap = p.perExt[ext]?.maxCount;
      if (cap != null && n > cap) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Too many .${ext} files (>${cap})`,
        });
      }
    }
  });
}

/**
 * Optional wrappers: treat empty arrays as undefined
 * */
export const optionalFiles = (policy?: FilePolicy) =>
  z.preprocess(
    (v) => (v == null || (Array.isArray(v) && v.length === 0) ? undefined : v),
    files(policy).optional(),
  );
