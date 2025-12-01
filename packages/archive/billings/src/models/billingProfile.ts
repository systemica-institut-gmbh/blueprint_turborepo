import { model, Schema, type InferSchemaType } from "mongoose";
import { applyDataRetentionPlugin } from "@repo/plugins/data-retention";

export enum BillingProfileStatus {
  TRIAL = "trial",
  ACTIVE = "active",
  CANCELLED = "cancelled",
  PAUSED = "paused",
}

export enum BillingProfileType {
  SUBSCRIPTION = "subscription",
  USAGE = "usage",
}

// ADD: Payment method enum
export enum PaymentMethod {
  MOLLIE = "mollie",
  INHOUSE = "inhouse",
}

const schema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  planId: {
    type: Schema.Types.ObjectId,
    ref: "Plan",
    required: true,
    index: true,
  },
  quantity: {
    type: Number,
    default: 1,
  },
  status: {
    type: String,
    enum: Object.values(BillingProfileStatus),
    required: true,
  },
  type: {
    type: String,
    enum: Object.values(BillingProfileType),
    required: true,
  },
  paymentMethod: {
    type: String,
    enum: Object.values(PaymentMethod),
    required: true,
  },

  // Subscription-specific
  subscription: {
    cycleCount: {
      type: Number,
      default: 0,
    },
    nextBillingDate: {
      type: Date,
    },
    trialEndsAt: {
      type: Date,
    },
    unpaidInvoiceCount: {
      type: Number,
      default: 0,
    },
  },

  // Usage-specific
  usage: {
    periodStart: {
      type: Date,
    },
    accumulated: {
      type: Number,
      default: 0,
    },
  },

  // Cancellation tracking
  cancelledAt: {
    type: Date,
  },
  accessEndsAt: {
    type: Date,
  },
  cancellationType: {
    type: String,
    enum: ["cancellation", "withdrawal"],
  },
  cancellationReason: {
    type: String,
  },
});

// Unique constraint: one profile per plan per user
schema.index({ userId: 1, planId: 1 }, { unique: true });

// Apply data retention plugin
schema.plugin(applyDataRetentionPlugin, {
  retentionDays: 30,
});

export type BillingProfile = InferSchemaType<typeof schema>;
export const BillingProfile = model("BillingProfile", schema);