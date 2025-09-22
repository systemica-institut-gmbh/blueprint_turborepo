import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { brandingData } from "../interfaces/branding";

export interface branding extends brandingData {
  userId: mongoose.Types.ObjectId | string;
  createdAt: Date;
  updatedAt: Date;
}

const brandingSchema = new Schema<branding>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true, unique: true },
    logoSrc: { type: String },
    logoHref: { type: String },
    logoAlt: { type: String },
    senderFooterName: { type: String },
    senderStreetAddress: { type: String },
    senderPlace: { type: String },
    senderPostCode: { type: String },
    senderVATorTaxID: { type: String },
    senderTelephone: { type: String },
    senderEmailAddress: { type: String },
    senderWebAddress: { type: String },
    senderClosingName: { type: String },
  },
  { timestamps: true }
);

export const brandingModel: Model<branding> =
  mongoose.models.branding || mongoose.model<branding>("branding", brandingSchema);
