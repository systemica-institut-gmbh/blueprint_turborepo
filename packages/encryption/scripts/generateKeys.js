#!/usr/bin/env node

// Script to generate secure keys for development/testing
// DO NOT use these keys in production - use 1Password instead!

const sodium = require("libsodium-wrappers");

async function generateKeys() {
  await sodium.ready;

  console.log(" Generating secure keys for @rrfo/encryption\n");
  console.log(" WARNING: These keys are for DEVELOPMENT/TESTING only!");
  console.log(" For production, use 1Password to manage your KEKs.\n");

  // Generate two 32-byte keys for XChaCha20-Poly1305
  const kek1 = sodium.crypto_aead_xchacha20poly1305_ietf_keygen();
  const kek2 = sodium.crypto_aead_xchacha20poly1305_ietf_keygen();

  // Convert to base64 for easy storage
  const kek1Base64 = sodium.to_base64(kek1, sodium.base64_variants.ORIGINAL);
  const kek2Base64 = sodium.to_base64(kek2, sodium.base64_variants.ORIGINAL);

  console.log("Generated KEKs (base64 encoded):");
  console.log("================================\n");

  console.log("KEK1:", kek1Base64);
  console.log("KEK2:", kek2Base64);

  console.log("\n\nEnvironment Variables for .env file:");
  console.log("====================================\n");
  console.log(`# Development Keys (Generated ${new Date().toISOString()})`);
  console.log("USE_ENV_KEYS=true");
  console.log(`KEK1_ENV=${kek1Base64}`);
  console.log("KEK1_VERSION_ENV=v1");
  console.log(`KEK2_ENV=${kek2Base64}`);
  console.log("KEK2_VERSION_ENV=v1");

  console.log("\n\n1Password Item Format:");
  console.log("======================\n");
  console.log("Create two items in your vault:");
  console.log("\nItem 1:");
  console.log(" Title: KEK1_v1");
  console.log(` Password/Key field: ${kek1Base64}`);
  console.log("\nItem 2:");
  console.log(" Title: KEK2_v1");
  console.log(` Password/Key field: ${kek2Base64}`);

  console.log("\n Keys generated successfully!");
  console.log("\n Next steps:");
  console.log(
    " 1. Copy the environment variables to your .env file for development",
  );
  console.log(
    " 2. For production, create the items in 1Password as shown above",
  );
  console.log(" 3. Never commit these keys to version control!");
}

generateKeys().catch(console.error);
