import { beforeAll, describe, expect, test } from "bun:test";
import sodium from "libsodium-wrappers";

import { seal, unseal } from "../src/index";

const setupEnv = async () => {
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
};

beforeAll(async () => {
  await setupEnv();
});

describe("AAD and header binding", () => {
  test("tampering any header field (kid/kver/alg/wrapVersion/context) fails to decrypt", async () => {
    const env = await seal("hello");

    const mutate = (fn: (e: any) => void) => {
      const clone = JSON.parse(JSON.stringify(env));
      fn(clone);
      return clone;
    };

    // kid (tamper both wrapped keys)
    await expect(
      unseal(
        mutate((e) => {
          e.wrappedDEK1.kid = "KEK9";
          e.wrappedDEK2.kid = "KEK9";
        }),
      ),
    ).rejects.toThrow();
    // kver (tamper both wrapped keys)
    await expect(
      unseal(
        mutate((e) => {
          e.wrappedDEK1.kekVersion = "v9";
          e.wrappedDEK2.kekVersion = "v9";
        }),
      ),
    ).rejects.toThrow();
    // alg (tamper both)
    await expect(
      unseal(
        mutate((e) => {
          e.wrappedDEK1.alg = "OtherAlg";
          e.wrappedDEK2.alg = "OtherAlg";
        }),
      ),
    ).rejects.toThrow();
    // wrapVersion (tamper both)
    await expect(
      unseal(
        mutate((e) => {
          e.wrappedDEK1.wrapVersion = "v9";
          e.wrappedDEK2.wrapVersion = "v9";
        }),
      ),
    ).rejects.toThrow();
    // context (tamper both)
    await expect(
      unseal(
        mutate((e) => {
          e.wrappedDEK1.context = "WRONGCTX";
          e.wrappedDEK2.context = "WRONGCTX";
        }),
      ),
    ).rejects.toThrow();
  });

  test("tampering nonce or ciphertext fails to decrypt", async () => {
    const env = await seal("world");
    const bad1 = { ...env, ciphertext: "A" + env.ciphertext.slice(1) };
    await expect(unseal(bad1)).rejects.toThrow();
  });

  test("wrong KEK version (metadata) fails to decrypt", async () => {
    const env = await seal("abc");
    const bad = JSON.parse(JSON.stringify(env));
    bad.wrappedDEK1.kekVersion = "v2";
    bad.wrappedDEK2.kekVersion = "v2";
    await expect(unseal(bad)).rejects.toThrow();
  });
});
