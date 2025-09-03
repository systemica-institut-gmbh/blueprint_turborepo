import {
  generateCipher,
  getNextCipherChar,
} from "@repo/shared/utils/security/generateCipher";
import { Schema, model, type InferSchemaType } from "mongoose";
import { ClientDetail } from "./clientDetail";

const schema = new Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    details: {
      type: Schema.Types.ObjectId,
      ref: "ClientDetails",
      required: true,
    },
    cipher: {
      type: String,
      required: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

schema.index({ cipher: 1, createdBy: 1 }, { unique: true });

// hook to generate cipher
schema.pre("save", async function (next) {
  const client = this;

  // Skip if cipher already exists or birthdate is missing
  if (client.cipher || !client.details) {
    return next();
  } else {
    try {
      const detailsDoc = await ClientDetails.findOne({
        _id: client.details,
      }).select("birthdate");

      if (!detailsDoc) {
        throw new Error("Client details not found");
      }

      if (!detailsDoc.birthdate) {
        throw new Error("Client details birthdate not found");
      }

      if (!client?.firstName || !client?.lastName || !client.createdBy) {
        throw new Error(
          "Client must have first name, last name, and createdBy for cipher generation",
        );
      }

      // Use the shared generateCipher utility for consistency
      const baseCipher = generateCipher(
        client.firstName,
        client.lastName,
        detailsDoc.birthdate.toISOString(),
      );

      // Find existing ciphers for this specific user (createdBy)
      const existingClientsWithCipher = await Client.aggregate([
        { $match: { createdBy: client.createdBy } },
        {
          $lookup: {
            from: "clientdetails",
            localField: "details",
            foreignField: "_id",
            as: "details",
          },
        },
        { $unwind: "$details" },
        {
          $match: {
            "details.cipher": { $regex: new RegExp(`^${baseCipher}`, "i") },
          },
        },
        { $project: { cipher: "$details.cipher" } },
      ]);

      const existingCiphers = existingClientsWithCipher.map(
        (item) => item.cipher,
      );

      // Get the next available character using the shared utility
      const nextChar = getNextCipherChar(existingCiphers);
      const finalCipher = baseCipher + nextChar;

      client.cipher = finalCipher;
      return next();
    } catch (error) {
      return next(error as Error);
    }
  }
});

export type Client = InferSchemaType<typeof schema>;
export const Client = model("Client", schema);
