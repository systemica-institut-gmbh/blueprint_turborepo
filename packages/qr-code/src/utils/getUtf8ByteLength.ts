const encoder =
  typeof TextEncoder !== "undefined" ? new TextEncoder() : undefined;

const byteLen = (s: string): number => {
  if (
    typeof Buffer !== "undefined" &&
    typeof Buffer.byteLength === "function"
  ) {
    return Buffer.byteLength(s, "utf8");
  }
  if (encoder) return encoder.encode(s).length;
  if (typeof Blob !== "undefined") return new Blob([s]).size;
  return unescape(encodeURIComponent(s)).length;
};

const canonicalize = (value: unknown, stack = new Set<unknown>()): unknown => {
  if (value === null) return null;

  const t = typeof value;
  if (t === "string" || t === "number" || t === "boolean") return value;
  if (t === "bigint") return (value as bigint).toString();
  if (t === "undefined" || t === "function" || t === "symbol") return undefined;

  if (
    value &&
    typeof value === "object" &&
    "toJSON" in value &&
    typeof (value as { toJSON: () => unknown }).toJSON === "function"
  ) {
    return canonicalize((value as { toJSON: () => unknown }).toJSON(), stack);
  }

  if (value instanceof ArrayBuffer)
    return value.byteLength === 0 ? [] : Array.from(new Uint8Array(value));
  if (ArrayBuffer.isView(value)) {
    const v = value as ArrayBufferView;
    return Array.from(new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
  }

  if (typeof Blob !== "undefined" && value instanceof Blob) {
    return { _blob: true, size: value.size, type: (value as Blob).type || "" };
  }

  if (value instanceof RegExp) return value.toString();

  if (value instanceof Map) {
    const entries: Array<[string, unknown]> = [];
    for (const [k, v] of value.entries()) {
      const kCanon = canonicalize(k, stack);
      entries.push([JSON.stringify(kCanon), canonicalize(v, stack)]);
    }
    entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return entries;
  }

  if (value instanceof Set) {
    const arr = Array.from(value, (v) => canonicalize(v, stack));
    arr.sort((a, b) => {
      const sa = JSON.stringify(a);
      const sb = JSON.stringify(b);
      return sa < sb ? -1 : sa > sb ? 1 : 0;
    });
    return arr;
  }

  if (stack.has(value as object)) return "[Circular]";
  stack.add(value as object);

  if (Array.isArray(value)) {
    const out = Array(value.length);
    for (let i = 0; i < value.length; i++) {
      const v = canonicalize(value[i], stack);
      out[i] = v === undefined ? null : v;
    }
    stack.delete(value as object);
    return out;
  }

  const keys = Object.keys(value as Record<string, unknown>).sort();
  const out: Record<string, unknown> = {};
  for (const k of keys) {
    const v = canonicalize((value as Record<string, unknown>)[k], stack);
    if (v !== undefined) out[k] = v;
  }
  stack.delete(value as object);
  return out;
};

const canonicalJSONStringify = (input: unknown): string =>
  JSON.stringify(canonicalize(input));

export function utf8Size(
  input: unknown,
  opts: { canonical?: boolean } = { canonical: true },
): number {
  if (typeof input === "string") return byteLen(input);
  if (input instanceof ArrayBuffer) return input.byteLength;
  if (ArrayBuffer.isView(input)) return (input as ArrayBufferView).byteLength;
  if (typeof Blob !== "undefined" && input instanceof Blob) return input.size;

  const s = opts.canonical
    ? canonicalJSONStringify(input)
    : (JSON.stringify(input) ?? String(input));
  return byteLen(s);
}
