import argon2 from "argon2";

import { PepperManager } from "../keyManagement/pepperManager";
import { logger } from "./logger";

export interface Argon2HashResult {
  hash: string; // Stored hash string, may include pepper version suffix
  pepperVersion: string;
}

export async function hashWithPepper(
  plaintext: string,
): Promise<Argon2HashResult> {
  const pepperManager = PepperManager.getInstance();
  const pepper = await pepperManager.getPepper();
  const peppered = Buffer.concat([
    Buffer.from(plaintext, "utf8"),
    Buffer.from(pepper.value),
  ]);
  const hash = await argon2.hash(peppered, {
    type: argon2.argon2id,
    memoryCost: 19456, // ~19MB
    timeCost: 2,
    parallelism: 1,
  });
  // Append pepper version for future verification after rotation
  const stored = `${hash}::pepver:${pepper.version}`;
  return { hash: stored, pepperVersion: pepper.version };
}

export async function verifyHash(
  plaintext: string,
  storedHash: string,
  pepperVersion?: string,
): Promise<boolean> {
  // Gracefully handle missing or invalid stored hash
  if (typeof storedHash !== "string" || storedHash.length === 0) {
    return false;
  }

  // Extract pepper version suffix if present
  let baseHash = storedHash;
  const version = pepperVersion?.trim();
  let suffixVersion: string | undefined;
  const marker = "::pepver:";
  const idx = storedHash.indexOf(marker);
  if (idx !== -1) {
    baseHash = storedHash.substring(0, idx);
    suffixVersion = storedHash.substring(idx + marker.length).trim();
  }

  try {
    const pepperManager = PepperManager.getInstance();
    // If no explicit version is provided but the hash carries a suffix,
    // require the environment's current pepper version to match the suffix.
    if (!version && suffixVersion) {
      const current = await pepperManager.getPepper();
      if (current.version !== suffixVersion) {
        return false;
      }
    }

    const pepper = await pepperManager.getPepper(version);
    const peppered = Buffer.concat([
      Buffer.from(plaintext, "utf8"),
      Buffer.from(pepper.value),
    ]);
    return await argon2.verify(baseHash, peppered);
  } catch (err) {
    // Covers both pepper lookup errors and argon2 verification failures
    logger.warn("verifyHash failed", err as any);
    return false;
  }
}
