import { model, Schema, type InferSchemaType } from "mongoose";

const schema = new Schema(
  {
    credentialId: { type: String, required: true },
    publicKey: { type: String, required: true },
    transports: { type: [String], required: true },
    counter: { type: Number },
  },
  { timestamps: true },
);

export type Passkey = InferSchemaType<typeof schema>;
export const Passkey = model("Passkey", schema);
