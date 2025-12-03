import { model, Schema, type InferSchemaType } from "mongoose";
import { applyDataRetentionPlugin } from "@repo/plugins/data-retention";

import { buildPriceId } from "../utils/id";

const schema = new Schema({
  id: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  planId: {
    type: Schema.Types.ObjectId,
    ref: "Plan",
    required: true,
    index: true,
  },
  currency: {
    type: String,
    required: true,
    uppercase: true,
    default: "EUR",
  },
  price: {
    type: Number,
    required: true,
  },
  extendedPrice: {
    type: Number,
    required: true,
  },
  vat: {
    type: Number,
    required: true,
    default: 19,
  },
  startDate: {
    type: Date,
    required: true,
  },
  endDate: {
    type: Date,
    default: null,
  },
});

// Pre-save hook to generate or refresh ID
schema.pre("save", async function (next) {
  if (
    !this.isNew &&
    !this.isModified("currency") &&
    !this.isModified("startDate") &&
    !this.isModified("planId")
  ) {
    return next();
  }

    const Plan = model("Plan");
    const plan = await Plan.findById(this.planId);
    if (plan) {
    this.id = buildPriceId(plan.id, this.startDate, this.currency);
  }
  next();
});

// Prevent overlapping date ranges for same plan + currency
schema.index({ planId: 1, currency: 1, startDate: 1, endDate: 1 });

// Apply data retention plugin
schema.plugin(applyDataRetentionPlugin, {
  retentionDays: 30,
});

export type Price = InferSchemaType<typeof schema>;
export const Price = model("Price", schema);
