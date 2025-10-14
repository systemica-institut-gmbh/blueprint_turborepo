import { getBunnyPullBaseUrl } from "@repo/https-bunny";

export interface CdnBuildOptions {
  pullBaseResolver?: () => string;
}

export function stripUrlSearchAndHash(value: string): string {
  if (!value) {
    return value;
  }
  try {
    const hasProtocol = /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(value);
    const url = new URL(hasProtocol ? value : `relative://${value}`);
    url.search = "";
    url.hash = "";
    const serialized = url.toString();
    return hasProtocol ? serialized : serialized.replace(/^relative:\/\//, "");
  } catch {
    const queryIndex = value.indexOf("?");
    const hashIndex = value.indexOf("#");
    let end = value.length;
    if (queryIndex !== -1 && queryIndex < end) {
      end = queryIndex;
    }
    if (hashIndex !== -1 && hashIndex < end) {
      end = hashIndex;
    }
    return value.slice(0, end);
  }
}

export function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

export function stripLeadingSlashes(value: string): string {
  return value.replace(/^\/+/, "");
}

export function normalizeStorageKey(pathname: string): string {
  let candidate = stripUrlSearchAndHash(pathname.trim());
  if (!candidate) {
    throw new Error("Storage key is required");
  }

  if (isHttpUrl(candidate)) {
    try {
      const url = new URL(candidate);
      candidate = url.pathname;
    } catch {
      candidate = candidate.replace(/^https?:\/\/[^\/]+\//i, "");
    }
  } else {
    const slashIndex = candidate.indexOf("/");
    const firstSegment =
      slashIndex === -1 ? candidate : candidate.slice(0, slashIndex);
    const looksLikeHost =
      firstSegment.includes(".") || firstSegment.includes(":");
    if (looksLikeHost) {
      candidate = candidate.slice(firstSegment.length + 1);
    }
  }

  candidate = stripUrlSearchAndHash(candidate);
  candidate = stripLeadingSlashes(candidate);

  if (!candidate) {
    throw new Error("Storage key resolved to an empty value");
  }

  return candidate;
}

export function buildCdnUrl(
  storagePath: string,
  options: CdnBuildOptions = {},
): string | undefined {
  const base = resolvePullBase(options);
  if (!base) {
    return undefined;
  }

  const normalizedBase = base.replace(/\/+$/u, "");
  const normalizedKey = normalizeStorageKey(storagePath);
  return `${normalizedBase}/${normalizedKey}`;
}

export function buildCdnCandidates(
  storagePath: string,
  originalPath: string,
  options: CdnBuildOptions = {},
): string[] {
  const normalizedKey = normalizeStorageKey(storagePath);
  const candidates = new Set<string>();

  if (originalPath && isHttpUrl(originalPath)) {
    const sanitized = stripUrlSearchAndHash(originalPath);
    candidates.add(sanitized);
    if (sanitized !== originalPath) {
      candidates.add(originalPath);
    }
  }

  const fromPullZone = buildCdnUrl(normalizedKey, options);
  if (fromPullZone) {
    candidates.add(fromPullZone);
  }

  return Array.from(candidates);
}

function resolvePullBase(options: CdnBuildOptions): string | undefined {
  if (options.pullBaseResolver) {
    return options.pullBaseResolver();
  }

  try {
    return getBunnyPullBaseUrl();
  } catch {
    return undefined;
  }
}
