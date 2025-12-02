import { beforeAll, expect, test } from "bun:test";
import sodium from "libsodium-wrappers";

import { seal, unseal } from "../src/index";

beforeAll(async () => {
  await sodium.ready;
  process.env.USE_ENV_KEYS = "true";
  process.env.KEK1_ENV = sodium.to_base64(
    sodium.crypto_aead_xchacha20poly1305_ietf_keygen(),
    sodium.base64_variants.ORIGINAL,
  );
  process.env.KEK1_VERSION_ENV = "v1";
  process.env.KEK2_ENV = sodium.to_base64(
    sodium.crypto_aead_xchacha20poly1305_ietf_keygen(),
    sodium.base64_variants.ORIGINAL,
  );
  process.env.KEK2_VERSION_ENV = "v1";
});

test("round-trip many random strings", async () => {
  for (let i = 0; i < 100; i++) {
    const size = Math.floor(Math.random() * 1024);
    const buf = sodium.randombytes_buf(size);
    const s = Buffer.from(buf).toString("base64");
    const env = await seal(s);
    const out = await unseal(env);
    expect(out.toString()).toBe(s);
  }
});
