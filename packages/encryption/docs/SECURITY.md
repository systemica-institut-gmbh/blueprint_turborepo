# Security Design

This package implements hardened envelope encryption with strict header binding,
domain-separated subkeys, nonce safety, uniform error surfaces, and memory
hygiene.

## AEAD

- XChaCha20-Poly1305 for data and for wrapping DEKs
- 24-byte nonces generated via CSPRNG (libsodium)

## AAD and headers

- Canonical TLV AAD binds ciphertext to a self-describing header
- Header fields: `kid`, `kver`, `alg`, `wrapVersion`, `context`, plus schema
  version
- AAD wire format: `[tag:1][len:2 big-endian][value:len] ...` in fixed order
- On unwrap, AAD is derived from the stored header; KEK id/version are verified
  before decrypt

## Key separation

- Per-purpose subkey derived from KEK using `crypto_kdf_derive_from_key`
- Context string is `KWv1AEAD` (8 bytes) for domain separation

## Nonce policy

- 24-byte nonces from CSPRNG
- In-process bounded LRU cache per `(kid,kver)` guards against accidental reuse

## Uniform errors

- External errors are generic (e.g., "Failed to decrypt data") to avoid
  side-channel leakage
- Internals log detailed codes for diagnosis

## Memory hygiene

- Sensitive buffers (derived AEAD keys, AAD buffers) are zeroed with
  `sodium.memzero` after use

## API correctness

- AEAD decrypt signature:
  `crypto_aead_xchacha20poly1305_ietf_decrypt(secret_nonce=null, ciphertext, aad, nonce, key)`
- AAD is never null during wrapping/unwrapping of DEKs; plaintext decrypt of
  data uses `aad=null`

## Threat considerations

- Header tampering is detected via AAD authentication
- Wrong KEK id/version is rejected prior to decrypt
- Nonce collisions mitigated via CSPRNG + LRU guard (process-local)
- Log output is controlled via `LOG_LEVEL`, suppressed during tests
