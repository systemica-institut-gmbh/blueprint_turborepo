import { model, Schema, type InferSchemaType } from "mongoose";

// import { applyEncryption } from "@rrfo/encryption";
// import { applyDataRetentionPlugin } from "@blueprint/shared/plugins/dataRetention/applyDataRetentionPlugin";
import bcrypt from "bcryptjs";

const schema = new Schema({
  hash: {
    type: String,
    required: true,
    secret: true,
  },
  recoveryOption: {
    type: String,
    default: "Email Verification",
    secret: true,
  },
});

// Hash password before saving
schema.pre("save", async function (next) {
  if (this.isModified("hash")) {
    const saltRounds = 10;
    this.hash = await bcrypt.hash(this.hash, saltRounds);
  }
  next();
});

// passwordSchema.plugin(applyEncryption);

export type Password = InferSchemaType<typeof schema>;
export const Password = model("Password", schema);
