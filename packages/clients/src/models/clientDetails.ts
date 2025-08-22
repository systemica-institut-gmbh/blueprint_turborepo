import { model, Schema, type InferSchemaType } from "mongoose";

import { Client } from "./client";

const schema = new Schema(
  {
    title: {
      type: String,
      enum: ["Mr", "Mrs"],
      default: "Mr",
    },
    birthdate: { type: Date },
    cipher: {
      type: String,
      required: true,
      unique: true,
    },
    ownCipher: {
      type: String,
      unique: true,
      required: false,
    },
  },
  { timestamps: true }
);

// hook to generate cipher
schema.pre("save", async function (next) {
  const detailsDoc = this;

  if (detailsDoc.cipher || !detailsDoc.birthdate)
    throw new Error(
      "Client details have already cipher or the birthdate is missing for cipher generation!"
    );

  const client = await Client.findOne({ details: detailsDoc._id });

  if (!client?.firstName || !client?.lastName)
    throw new Error(
      "Client must have first and last name for cipher generation"
    );

  const firstLetterLastName = client.lastName[0]?.toUpperCase();
  const firstLetterFirstName = client.firstName[0]?.toUpperCase();
  const date = new Date(detailsDoc.birthdate);
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yy = String(date.getFullYear()).slice(-2);

  const baseCipher = `${firstLetterLastName}${firstLetterFirstName}${dd}${mm}${yy}`;

  // Check if cipher already exists
  const cipherExists = await ClientDetails.findOne({
    cipher: baseCipher,
  });

  if (!cipherExists) {
    detailsDoc.cipher = baseCipher;
    return next();
  }

  // Cipher conflict exists — generate a unique one with suffix
  let counter = 1;
  let uniqueCipher = `${baseCipher}-${counter}`;
  while (await ClientDetails.exists({ cipher: uniqueCipher })) {
    counter++;
    uniqueCipher = `${baseCipher}-${counter}`;
  }

  detailsDoc.cipher = uniqueCipher;
  return next();
});

export type ClientDetails = InferSchemaType<typeof schema>;
export const ClientDetails = model("ClientDetails", schema);
