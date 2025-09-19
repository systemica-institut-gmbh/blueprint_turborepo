import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { brandingData } from "../interfaces/branding";

export interface emailBranding extends brandingData {
  userId: mongoose.Types.ObjectId | string;
  createdAt: Date;
  updatedAt: Date;
}

const emailBrandingSchema = new Schema<emailBranding>(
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

export const emailBrandingModel: Model<emailBranding> =
  mongoose.models.emailBranding || mongoose.model<emailBranding>("emailBranding", emailBrandingSchema);
