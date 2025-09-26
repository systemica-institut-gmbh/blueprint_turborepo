import { describe, expect, test } from "bun:test";
import "./setup";
import { encryptBuffer, decryptBuffer } from "../src/processors/transformers";

describe("transformers", () => {
  test("encrypt/decrypt roundtrip", async () => {
    const input = Buffer.from("roundtrip", "utf8");
    const { envelope, ciphertext } = await encryptBuffer(input);
    expect(envelope).toBeDefined();
    expect(ciphertext.length).toBeGreaterThan(0);
    const out = await decryptBuffer(envelope, ciphertext);
    expect(out.toString("utf8")).toBe("roundtrip");
  });
});
