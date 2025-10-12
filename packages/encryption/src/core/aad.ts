import sodium from "libsodium-wrappers";
import type { KEK } from "../types/index";

/**
 * AAD wire format (canonical TLV):
 * [tag:1][len:2 big-endian][value:len] ...
 * Order:
 *  - 0x00: schema (1-byte version number)
 *  - 0x01: kid (UTF-8)
 *  - 0x02: kver (UTF-8)
 *  - 0x03: alg (UTF-8)
 *  - 0x04: wrapVersion (UTF-8)
 *  - 0x05: context (UTF-8)
 */
export enum AADTag {
  Schema = 0x00,
  Kid = 0x01,
  Kver = 0x02,
  Alg = 0x03,
  WrapVersion = 0x04,
  Context = 0x05,
}

export interface WrapHeader {
  kid: string;
  kver: string;
  alg: string;
  wrapVersion: string;
  context: string;
}

export const AAD_SCHEMA_VERSION = 1;
export const DEFAULT_ALG = "XChaCha20-Poly1305";
export const DEFAULT_WRAP_VERSION = "v1";
export const DEFAULT_CONTEXT = "KWv1AEAD"; // 8 chars, also used for KDF context

export function buildWrapHeader(kid: string, kver: string): WrapHeader {
  return {
    kid,
    kver,
    alg: DEFAULT_ALG,
    wrapVersion: DEFAULT_WRAP_VERSION,
    context: DEFAULT_CONTEXT,
  };
}

export function encodeAAD(header: WrapHeader): Uint8Array {
  const toField = (
    tag: AADTag,
    str: string | Uint8Array,
  ): [number, Uint8Array] => {
    const val = typeof str === "string" ? sodium.from_string(str) : str;
    if (val.length > 0xffff) {
      throw new Error("AAD field too long");
    }
    return [tag, val];
  };

  const fields: Array<[number, Uint8Array]> = [
    toField(AADTag.Schema, new Uint8Array([AAD_SCHEMA_VERSION])),
    toField(AADTag.Kid, header.kid),
    toField(AADTag.Kver, header.kver),
    toField(AADTag.Alg, header.alg),
    toField(AADTag.WrapVersion, header.wrapVersion),
    toField(AADTag.Context, header.context),
  ];

  const totalLen = fields.reduce((acc, [, v]) => acc + 1 + 2 + v.length, 0);
  const out = new Uint8Array(totalLen);
  let off = 0;
  for (const [tag, val] of fields) {
    out[off++] = tag & 0xff;
    out[off++] = (val.length >>> 8) & 0xff;
    out[off++] = val.length & 0xff;
    out.set(val, off);
    off += val.length;
  }
  return out;
}

export function deriveAeadKey(kek: KEK): Uint8Array {
  const subkeyLen = 32;
  const subkeyId = parseVersionToId(kek.version);
  return sodium.crypto_kdf_derive_from_key(
    subkeyLen,
    subkeyId,
    DEFAULT_CONTEXT,
    kek.key,
  );
}

function parseVersionToId(version: string): number {
  const m = version.match(/\d+/);
  const n = m ? parseInt(m[0], 10) : 0;
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

// Bounded per-(kid,kver) LRU nonce cache to guard against in-process reuse
const NONCE_LRU_CAP = 32;
const nonceCache: Map<string, { recent: string[]; set: Set<string> }> =
  new Map();

export function generateUniqueNonce(kid: string, kver: string): Uint8Array {
  const key = `${kid}:${kver}`;
  const entry = nonceCache.get(key) || { recent: [], set: new Set<string>() };
  for (let i = 0; i < 3; i++) {
    const nonce = sodium.randombytes_buf(
      sodium.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES,
    );
    const b64 = sodium.to_base64(nonce, sodium.base64_variants.ORIGINAL);
    if (!entry.set.has(b64)) {
      entry.recent.push(b64);
      entry.set.add(b64);
      if (entry.recent.length > NONCE_LRU_CAP) {
        const oldest = entry.recent.shift()!;
        entry.set.delete(oldest);
      }
      nonceCache.set(key, entry);
      return nonce;
    }
  }
  // Practically unreachable, but return a fresh nonce regardless
  return sodium.randombytes_buf(
    sodium.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES,
  );
}
