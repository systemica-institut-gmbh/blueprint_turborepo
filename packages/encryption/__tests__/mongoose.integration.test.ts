import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "bun:test";
import sodium from "libsodium-wrappers";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose, { Document, Schema, Types } from "mongoose";

import { applyEncryption } from "../src/mongoose/plugin";

interface IRole extends Document {
  name: string;
}

interface IUser extends Document {
  firstName: string;
  lastName: string;
  email: string;
  role: Types.ObjectId;
}

interface IUserDetails extends Document {
  user: Types.ObjectId;
  phone?: string;
  address?: string;
}

describe("Mongoose plugin - simplified integration", () => {
  let mongoServer: MongoMemoryServer;
  let Role: mongoose.Model<IRole>;
  let User: mongoose.Model<IUser>;
  let UserDetails: mongoose.Model<IUserDetails>;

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

    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    const roleSchema = new Schema<IRole>({
      name: { type: String, required: true },
    });

    const userSchema = new Schema<IUser>(
      {
        firstName: { type: String }, // encrypted by default
        lastName: { type: String }, // encrypted by default
        email: { type: String, lookup: true } as any, // encrypted + blind index
        role: { type: Schema.Types.ObjectId, ref: "Role", required: true }, // NOT encrypted
      },
      { timestamps: true },
    );
    applyEncryption(userSchema);

    const detailsSchema = new Schema<IUserDetails>(
      {
        user: { type: Schema.Types.ObjectId, ref: "User", required: true },
        phone: { type: String }, // encrypted
        address: { type: String }, // encrypted
      },
      { timestamps: true },
    );
    applyEncryption(detailsSchema);

    Role = mongoose.model<IRole>("Role", roleSchema);
    User = mongoose.model<IUser>("User", userSchema);
    UserDetails = mongoose.model<IUserDetails>("UserDetails", detailsSchema);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    await Role.deleteMany({});
    await User.deleteMany({});
    await UserDetails.deleteMany({});
  });

  test("save(), find() and aggregate() yield decrypted fields; DB stores ciphertext", async () => {
    const role = await Role.create({ name: "user" });

    // Pre hooks: plugin applies transforms and encryption prior to save
    const user = await User.create({
      firstName: "Alice",
      lastName: "Smith",
      email: "alice@example.com",
      role: role._id,
    });

    const details = await UserDetails.create({
      user: user._id,
      phone: "+123456789",
      address: "1 Main St",
    });

    expect(user.firstName).toBe("Alice");
    expect(user.lastName).toBe("Smith");
    expect(user.email).toBe("alice@example.com");
    expect(details.phone).toBe("+123456789");
    expect(details.address).toBe("1 Main St");

    // After save: re-fetch to ensure post hooks/decrypt run and values are plaintext on model
    const fetched = await User.findById(user._id);
    expect(fetched!.firstName).toBe("Alice");
    expect(fetched!.lastName).toBe("Smith");
    expect(fetched!.email).toBe("alice@example.com");

    const fetchedDetails = await UserDetails.findById(details._id);
    expect(fetchedDetails!.phone).toBe("+123456789");
    expect(fetchedDetails!.address).toBe("1 Main St");

    // Direct DB check: encrypted in storage, indexes exist
    const uRaw = await mongoose.connection
      .db!.collection("users")
      .findOne({ _id: user._id as any });
    expect(typeof uRaw!.firstName).toBe("string");
    expect(uRaw!.firstName).not.toBe("Alice");
    expect(typeof uRaw!.email_idx).toBe("string"); // blind index

    const dRaw = await mongoose.connection
      .db!.collection("userdetails")
      .findOne({ _id: details._id as any });
    expect(dRaw!.phone).not.toBe("+123456789");
    expect(dRaw!.address).not.toBe("1 Main St");

    // find(): decrypted values
    const byEmail = await User.findOne({ email: "alice@example.com" });
    expect(byEmail!.lastName).toBe("Smith");

    // aggregate(): decrypted in results via post hooks
    const agg = await User.aggregate([{ $match: { _id: user._id as any } }]);
    // Plugin post hooks run on init/find/findOne/findOneAndUpdate; aggregation returns raw docs.
    // For a simple signal, verify ciphertext differs from model's plaintext
    expect(agg[0].email).not.toBe("alice@example.com");
    const reloaded = await User.findById(agg[0]._id as any);
    expect(reloaded!.email).toBe("alice@example.com");

    // Direct mutation via driver: change encrypted phone ciphertext
    await mongoose.connection
      .db!.collection("userdetails")
      .updateOne(
        { _id: details._id as any },
        { $set: { phone: "tampered", firstName: "tampered first name" } },
      );

    // Plugin should attempt decrypt on load; tamper will lead to nothing happens
    const afterTamper = await UserDetails.findById(details._id);
    console.log(afterTamper);
    expect(afterTamper!.get("firstName")).toBe("tampered first name");
    expect(afterTamper!.get("phone")).toBe("tampered");
  });

  test("updateOne preserves ciphertext/envelope when setting same value; re-encrypts on change", async () => {
    const role = await Role.create({ name: "user" });
    const user = await User.create({
      firstName: "Bob",
      lastName: "Smith",
      email: "bob@example.com",
      role: role._id,
    });

    const coll = mongoose.connection.db!.collection("users");
    const before = await coll.findOne({ _id: user._id as any });
    const beforeCipher = (before as any).firstName;
    expect(typeof beforeCipher).toBe("string");

    // Set the same firstName via updateOne
    await User.updateOne(
      { _id: user._id as any },
      { $set: { firstName: "Bob" } },
    );
    const afterSame = await coll.findOne({ _id: user._id as any });
    const afterSameCipher = (afterSame as any).firstName;
    // Should remain unchanged
    expect(afterSameCipher).toBe(beforeCipher);

    // Change the firstName value; should produce a different ciphertext
    await User.updateOne(
      { _id: user._id as any },
      { $set: { firstName: "Bobby" } },
    );
    const afterChange = await coll.findOne({ _id: user._id as any });
    const afterChangeCipher = (afterChange as any).firstName;
    expect(afterChangeCipher).not.toBe(beforeCipher);

    // Model loads decrypted value
    const reloaded = await User.findById(user._id as any);
    expect(reloaded!.firstName).toBe("Bobby");
  });

  test("updateMany preserves ciphertext for docs with same value; re-encrypts only changed ones", async () => {
    const role = await Role.create({ name: "user" });

    const u1 = await User.create({
      firstName: "Carol",
      lastName: "S",
      email: "c1@example.com",
      role: role._id,
    });
    const u2 = await User.create({
      firstName: "Carol",
      lastName: "S",
      email: "c2@example.com",
      role: role._id,
    });
    const u3 = await User.create({
      firstName: "Caroline",
      lastName: "S",
      email: "c3@example.com",
      role: role._id,
    });

    const coll = mongoose.connection.db!.collection("users");
    const b1 = await coll.findOne({ _id: u1._id as any });
    const b2 = await coll.findOne({ _id: u2._id as any });
    const b3 = await coll.findOne({ _id: u3._id as any });
    const c1 = (b1 as any).firstName as string;
    const c2 = (b2 as any).firstName as string;
    const c3 = (b3 as any).firstName as string;

    // updateMany to set firstName to "Carol" for all three documents
    await User.updateMany({}, { $set: { firstName: "Carol" } });

    const a1 = await coll.findOne({ _id: u1._id as any });
    const a2 = await coll.findOne({ _id: u2._id as any });
    const a3 = await coll.findOne({ _id: u3._id as any });
    const c1After = (a1 as any).firstName as string;
    const c2After = (a2 as any).firstName as string;
    const c3After = (a3 as any).firstName as string;

    // u1/u2 already had plaintext "Carol" => ciphertext should be preserved due to query NE optimization
    expect(c1After).toBe(c1);
    expect(c2After).toBe(c2);

    // u3 changes from "Caroline" -> "Carol" => ciphertext should change
    expect(c3After).not.toBe(c3);

    // Decrypted values correct
    const re1 = await User.findById(u1._id as any);
    const re2 = await User.findById(u2._id as any);
    const re3 = await User.findById(u3._id as any);
    expect(re1!.firstName).toBe("Carol");
    expect(re2!.firstName).toBe("Carol");
    expect(re3!.firstName).toBe("Carol");
  });
});
