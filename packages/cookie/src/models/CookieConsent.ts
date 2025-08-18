import { model, Schema, type InferSchemaType } from "mongoose";

const CookieConsentSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    unique: true,
  },
  essential: [{ type: String, required: true }],
  external: {
    accepted: [{ type: String }],
    declined: [{ type: String }],
  },
  acceptedAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  version: { type: Number, required: true, default: 1 }, // increment when cookie policy updates
  source: {
    type: String,
    enum: ["manual", "default", "imported", "migrated"],
    default: "manual",
  },
});

// Optional: Auto-update `updatedAt` when saving
CookieConsentSchema.pre("save", function (next) {
  this.updatedAt = new Date();
  next();
});

export type CookieConsent = InferSchemaType<typeof CookieConsentSchema>;
export const CookieConsent = model("CookieConsent", CookieConsentSchema);
