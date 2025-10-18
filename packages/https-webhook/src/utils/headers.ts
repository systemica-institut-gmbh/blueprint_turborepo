export type HeaderInput =
  | Headers
  | Record<string, string | string[] | undefined | null>;

export type NormalizedHeaders = Record<string, string | string[]>;

export function normalizeHeaderValue(value: unknown): string | undefined {
  if (Array.isArray(value)) {
    for (const entry of value) {
      const normalized = normalizeHeaderValue(entry);
      if (normalized) {
        return normalized;
      }
    }
    return undefined;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }

  if (value == null) {
    return undefined;
  }

  const trimmed = String(value).trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function normalizeHeaderEntry(value: unknown): string | string[] | undefined {
  if (Array.isArray(value)) {
    const normalizedEntries: string[] = [];
    for (const entry of value) {
      const normalized = normalizeHeaderValue(entry);
      if (normalized) {
        normalizedEntries.push(normalized);
      }
    }
    if (normalizedEntries.length === 0) {
      return undefined;
    }
    return normalizedEntries.length === 1
      ? normalizedEntries[0]
      : normalizedEntries;
  }

  return normalizeHeaderValue(value);
}

export function normalizeHeaders(source: HeaderInput): NormalizedHeaders {
  const normalized: NormalizedHeaders = {};

  const assign = (key: string, value: unknown) => {
    const entry = normalizeHeaderEntry(value);
    if (entry === undefined) {
      return;
    }
    normalized[key.toLowerCase()] = entry;
  };

  if (source instanceof Headers) {
    source.forEach((value, key) => {
      assign(key, value);
    });
    return normalized;
  }

  for (const [key, value] of Object.entries(source)) {
    assign(key, value);
  }

  return normalized;
}

export function getFirstHeaderValue(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) {
    for (const entry of value) {
      const normalized = normalizeHeaderValue(entry);
      if (normalized) {
        return normalized;
      }
    }
    return undefined;
  }

  return normalizeHeaderValue(value);
}
