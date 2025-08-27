import { model, Schema, type InferSchemaType } from "mongoose";

import { Client } from "./client";
import { generateCipher } from "@repo/shared/utils/security/generateCipher";
import { getNextCipherChar } from "@repo/shared/utils/security/generateCipher";

const schema = new Schema(
  {
    title: {
      type: String,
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
