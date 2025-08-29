import { model, Schema, type InferSchemaType } from "mongoose";

// import { applyEncryption } from "@rrfo/encryption";

const schema = new Schema({
  secret: {
    type: String,
    default: null,
    personal: true,
  },
  qrCodeImageUrl: {
    type: String,
    default: null,
    personal: true,
  },
  recoveryOption: {
    type: String,
    default: "Recovery Code",
    personal: true,
  },
});

// totpSchema.plugin(applyEncryption);

export type Totp = InferSchemaType<typeof schema>;
export const Totp = model("Totp", schema);
