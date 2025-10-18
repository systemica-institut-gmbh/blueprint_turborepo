export function normalizeMime(candidate: unknown): string {
  if (typeof candidate === "string" && candidate.trim().length > 0) {
    return candidate.trim();
  }
  return "application/octet-stream";
}

export function normalizeFilename(
  candidate: unknown,
  storageKey: string,
): string {
  if (typeof candidate === "string" && candidate.trim().length > 0) {
    return candidate.trim();
  }
  const parts = storageKey.split("/");
  return parts[parts.length - 1] ?? storageKey;
}
