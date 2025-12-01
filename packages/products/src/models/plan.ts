import { model, Schema, type InferSchemaType } from "mongoose";
import { applyDataRetentionPlugin } from "@repo/plugins/data-retention";
import {
  ExitPolicyKind,
  ExitRefund,
  ExitEffective,
  ExitWindowMode,
  ExitAnchor,
  DEFAULT_WITHDRAWAL_POLICY,
  DEFAULT_CANCELLATION_POLICY,
} from "../interfaces/exitPolicy";
import { buildPlanId } from "../utils/id";

export enum BillingType {
  SUBSCRIPTION = "subscription",
  ADHOC = "adhoc",
  USAGE = "usage",
}

const exitPolicySchema = new Schema(
  {
    kind: {
      type: String,
      enum: Object.values(ExitPolicyKind),
      required: true,
    },
    // productType removed
    window: {
      mode: {
        type: String,
        enum: Object.values(ExitWindowMode),
        required: true,
      },
      days: Number,
      anchor: {
        type: String,
        enum: Object.values(ExitAnchor),
      },
    },
    effective: {
      type: String,
      enum: Object.values(ExitEffective),
      required: true,
    },
    refund: {
      type: String,
      enum: Object.values(ExitRefund), // Only "none" and "full" now
      required: true,
    },
    fee: {
      type: Number,
      default: 0,
    },
    constraints: {
      consumerOnly: Boolean,
      firstCycleOnly: Boolean,
    },
  },
  { _id: false },
);

const schema = new Schema({
  id: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  variantId: {
    type: Schema.Types.ObjectId,
    ref: "Variant",
    required: true,
    index: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  billingType: {
    type: String,
    enum: Object.values(BillingType),
    required: true,
  },
  cycleLength: {
    type: Number,
    required: function (this: InferSchemaType<typeof schema>) {
      return this.billingType === BillingType.SUBSCRIPTION;
    },
  },
  trialDays: {
    type: Number,
    default: 0,
  },
  cycleThreshold: {
    type: Number,
    default: 0,
  },
  exitPolicies: {
    type: [exitPolicySchema],
    default: [],
  },
});

// Pre-save hook to generate ID and set default exit policies
schema.pre("save", async function (next) {
  if (this.isNew || this.isModified("name")) {
      const Variant = model("Variant");
      const variant = await Variant.findById(this.variantId);
      if (variant) {
      this.id = buildPlanId(variant.id, this.name);
      }
    }

  if (this.isNew && (!this.exitPolicies || this.exitPolicies.length === 0)) {
      this.set("exitPolicies", [
        DEFAULT_WITHDRAWAL_POLICY,
        DEFAULT_CANCELLATION_POLICY,
      ]);
    }

  next();
});

// Unique constraint on variantId + name
schema.index({ variantId: 1, name: 1 }, { unique: true });

// Apply data retention plugin
schema.plugin(applyDataRetentionPlugin, {
  retentionDays: 30,
  cascadeDelete: async (planId) => {
    const Price = model("Price");
    await Price.deleteMany({ planId });
  },
});

export type Plan = InferSchemaType<typeof schema>;
export const Plan = model("Plan", schema);
