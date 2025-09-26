/**
 * Returns the UTF-8 byte length of various input types.
 * - string: encodes to UTF-8 and returns length
 * - Uint8Array: returns byteLength
 * - object/array: deterministically stringifies (stable key order) then measures
 * - other primitives: stringifies then measures
 */

const stableStringify = (value: unknown): string => {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>).sort(
    ([a], [b]) => (a < b ? -1 : a > b ? 1 : 0),
  );
  return `{${entries
    .map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`)
    .join(",")}}`;
};

export const getUtf8ByteLength = (
  input: string | Uint8Array | Record<string, unknown> | unknown[],
): number => {
  const encoder = new TextEncoder();
  if (typeof input === "string") {
    return encoder.encode(input).length;
  }
  if (input instanceof Uint8Array) {
    return input.byteLength;
  }
  const asString = stableStringify(input as unknown);
  return encoder.encode(asString).length;
};
