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
  { timestamps: true },
);

export type ClientDetail = InferSchemaType<typeof schema>;
export const ClientDetail = model("ClientDetail", schema);
