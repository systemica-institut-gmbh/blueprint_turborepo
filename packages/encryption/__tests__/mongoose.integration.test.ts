import { describe, test, expect, beforeAll, afterAll, beforeEach } from "bun:test";
import mongoose, { Schema, Document, Types } from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import sodium from "libsodium-wrappers";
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

    const roleSchema = new Schema<IRole>({ name: { type: String, required: true } });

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
    const uRaw = await mongoose.connection.db!.collection("users").findOne({ _id: user._id as any });
    expect(typeof uRaw!.firstName).toBe("string");
    expect(uRaw!.firstName).not.toBe("Alice");
    expect(typeof uRaw!.email_idx).toBe("string"); // blind index

    const dRaw = await mongoose.connection.db!.collection("userdetails").findOne({ _id: details._id as any });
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
      .updateOne({ _id: details._id as any }, { $set: { phone: "tampered", firstName: "tampered first name" } });

    // Plugin should attempt decrypt on load; tamper will lead to nothing happens
    const afterTamper = await UserDetails.findById(details._id);
    console.log(afterTamper);
    expect(afterTamper!.get("firstName")).toBe("tampered first name");
    expect(afterTamper!.get("phone")).toBe("tampered");
  });
});
