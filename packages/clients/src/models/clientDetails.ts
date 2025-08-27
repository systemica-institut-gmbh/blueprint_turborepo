import { model, Schema, type InferSchemaType } from "mongoose";

const schema = new Schema(
  {
    title: {
      type: String,
      trim: true,
    },
    birthdate: { type: Date },
    ownCipher: {
      type: String,
      required: false,
    },
  },
  { timestamps: true }
);

export type ClientDetails = InferSchemaType<typeof schema>;
export const ClientDetails = model("ClientDetails", schema);
