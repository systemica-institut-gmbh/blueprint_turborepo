import { stableStringify } from "../json/stableStringify";
/**
 * Returns the UTF-8 byte length of various input types.
 * - string: encodes to UTF-8 and returns length
 * - Uint8Array: returns byteLength
 * - object/array: deterministically stringifies (stable key order) then measures
 * - other primitives: stringifies then measures
 */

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
