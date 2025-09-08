import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { BrandingData } from "./../interfaces/branding";

export interface EmailBranding extends BrandingData {
  userId: mongoose.Types.ObjectId | string;
  createdAt: Date;
  updatedAt: Date;
}

const EmailBrandingSchema = new Schema<EmailBranding>(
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

export const EmailBrandingModel: Model<EmailBranding> =
  mongoose.models.EmailBranding || mongoose.model<EmailBranding>("EmailBranding", EmailBrandingSchema);
