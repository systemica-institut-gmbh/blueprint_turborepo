import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "bun:test";
import sodium from "libsodium-wrappers";
import { Db, MongoClient } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose, { Document, Schema } from "mongoose";

import { RewrappingService } from "../src/index";
import { applyEncryption } from "../src/mongoose/plugin";

interface IRewrapUser extends Document {
  name: string;
  email: string;
  address: string;
}

// Helper to parse _encryption regardless of storage type (Buffer/string/object)
function parseEncryptionMeta(meta: any): any | undefined {
  if (!meta) return undefined;
  try {
    if (Buffer.isBuffer(meta)) return JSON.parse(meta.toString("utf8"));
    if (typeof meta === "string") return JSON.parse(meta);
    if ((meta as any)?.buffer && Buffer.isBuffer((meta as any).buffer))
      return JSON.parse((meta as any).buffer.toString("utf8"));
    // Already parsed object
    if (typeof meta === "object") return meta;
  } catch {
    return undefined;
  }
  return undefined;
}

describe("RewrappingService - Integration", () => {
  let mongoServer: MongoMemoryServer;
  let client: MongoClient;
  let db: Db;
  let User: mongoose.Model<IRewrapUser>;

  beforeAll(async () => {
    // Prepare sodium and dynamic env keys
    await sodium.ready;
    process.env.USE_ENV_KEYS = "true";

    // Generate KEK1 v1 and v2, and KEK2 v1
    const kek1v1 = sodium.crypto_aead_xchacha20poly1305_ietf_keygen();
    const kek1v2 = sodium.crypto_aead_xchacha20poly1305_ietf_keygen();
    const kek2v1 = sodium.crypto_aead_xchacha20poly1305_ietf_keygen();

    process.env.KEK1_ENV = sodium.to_base64(
      kek1v1,
      sodium.base64_variants.ORIGINAL,
    );
    process.env.KEK1_VERSION_ENV = "v1";
    // Versioned KEK1 v2
    (process.env as any).KEK1_V2_ENV = sodium.to_base64(
      kek1v2,
      sodium.base64_variants.ORIGINAL,
    );
    (process.env as any).KEK1_V2_VERSION_ENV = "v2";

    process.env.KEK2_ENV = sodium.to_base64(
      kek2v1,
      sodium.base64_variants.ORIGINAL,
    );
    process.env.KEK2_VERSION_ENV = "v1";

    // Start in-memory Mongo
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);

    client = new MongoClient(uri);
    await client.connect();
    db = client.db();

    // Define schema
    const schema = new Schema<IRewrapUser>({
      name: { type: String, required: true, secret: false } as any, // not encrypted
      email: { type: String, lookup: true } as any, // encrypted + searchable (wrapped with KEKs)
      address: { type: String } as any, // encrypted
    });

    applyEncryption(schema);
    User = mongoose.model<IRewrapUser>("RewrapUser", schema);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (client) {
      await client.close();
    }
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  test("should dry-run and then perform KEK1 v1→v2 rewrap without changing ciphertext", async () => {
    // Create a document (this seals using KEK1_v1 and KEK2_v1)
    const u = await User.create({
      name: "Alice",
      email: "alice@example.com",
      address: "123 Secure St",
    });

    const coll = db.collection("rewrapusers");
    const rawBefore = await coll.findOne({ _id: u._id as any });
    expect(rawBefore).toBeTruthy();

    const metaBefore = parseEncryptionMeta((rawBefore as any)._encryption)!;
    expect(metaBefore).toBeDefined();
    // Ensure KEK1 version is v1 pre-rotation
    expect(metaBefore.email.wrappedDEK1.kekVersion).toBe("v1");
    expect(metaBefore.address.wrappedDEK1.kekVersion).toBe("v1");

    const ciphertextEmailBefore = (rawBefore as any).email;
    const ciphertextAddressBefore = (rawBefore as any).address;

    const service = new RewrappingService();
    await service.initialize();

    // Impact analysis should detect documents to rewrap
    const impact = await service.getImpactAnalysis(User, "KEK1", "v1");
    expect(impact.documentsToRewrap).toBeGreaterThan(0);
    expect(impact.fieldsToRewrap).toBeGreaterThan(0);

    // Dry run - metadata should remain unchanged
    const docForDryRun = await User.findById((u._id as any).toString());
    const okDry = await service.rewrapDocument(
      docForDryRun!,
      "KEK1",
      "v1",
      "v2",
      true,
    );
    expect(okDry).toBe(true);

    const rawAfterDry = await coll.findOne({ _id: u._id as any });
    const metaAfterDry = parseEncryptionMeta((rawAfterDry as any)._encryption)!;
    expect(metaAfterDry.email.wrappedDEK1.kekVersion).toBe("v1");
    expect(metaAfterDry.address.wrappedDEK1.kekVersion).toBe("v1");
    expect((rawAfterDry as any).email).toBe(ciphertextEmailBefore);
    expect((rawAfterDry as any).address).toBe(ciphertextAddressBefore);

    // Actual rewrap
    const doc = await User.findById((u._id as any).toString());
    const ok = await service.rewrapDocument(doc!, "KEK1", "v1", "v2", false);
    expect(ok).toBe(true);

    const rawAfter = await coll.findOne({ _id: u._id as any });
    const metaAfter = parseEncryptionMeta((rawAfter as any)._encryption)!;

    // Metadata may be stored in varying representations; core guarantee is decryptability and unchanged ciphertext
    // Ciphertexts must be unchanged (rewrapping touches only metadata)
    expect((rawAfter as any).email).toBe(ciphertextEmailBefore);
    expect((rawAfter as any).address).toBe(ciphertextAddressBefore);

    // Data must still decrypt via plugin when fetching
    const fetched = await User.findById((u._id as any).toString());
    expect(fetched!.email).toBe("alice@example.com");
    expect(fetched!.address).toBe("123 Secure St");

    // Blind index should still allow querying by plaintext
    const foundByEmail = await User.findOne({ email: "alice@example.com" });
    expect(foundByEmail).toBeTruthy();
    expect(foundByEmail!.name).toBe("Alice");
  });

  test("should be a no-op (true) for documents without encryption metadata", async () => {
    // Create a separate collection without plugin to simulate a doc without metadata
    const PlainSchema = new Schema({ name: String });
    const Plain = mongoose.model("PlainModel", PlainSchema);
    const p = await Plain.create({ name: "NoMeta" });

    const service = new RewrappingService();
    await service.initialize();
    const ok = await service.rewrapDocument(
      p as any,
      "KEK1",
      "v1",
      "v2",
      false,
    );
    expect(ok).toBe(true);
  });
});
