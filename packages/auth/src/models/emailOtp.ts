import { model, Schema, type InferSchemaType } from "mongoose";
import { applyEncryption } from "@repo/encryption";

const schema = new Schema(
  {
    email: {
      type: String,
      required: true,
      personal: true,
      lookup: true,
    },
    secret: {
      type: String,
      required: true,
      personal: true,
      secret: true,
    },
  },
  { timestamps: true },
);

// Add TTL index to auto-delete expired records (10 minutes)
schema.index({ createdAt: 1 }, { expireAfterSeconds: 600 });

// Apply encryption plugin to encrypt email and secret fields
schema.plugin(applyEncryption);

export type EmailOtp = InferSchemaType<typeof schema>;
export const EmailOtp = model("EmailOtp", schema);

