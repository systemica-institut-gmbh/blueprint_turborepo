import { model, Schema, type InferSchemaType } from "mongoose";
import { applyDataRetentionPlugin } from "@repo/plugins/data-retention";

export enum CycleStatus {
  PENDING = "pending",
  ACTIVE = "active",
  EXPIRED = "expired",
  HOLD = "hold",
  CANCELLED = "cancelled",
}

export enum CyclePaymentType {
  PAID = "paid",
  FREE = "free",
}

const schema = new Schema({
  user: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  product: {
    type: Schema.Types.ObjectId,
    ref: "Product",
    required: true,
    index: true,
  },
  billingProfile: {
    type: Schema.Types.ObjectId,
    ref: "BillingProfile",
    required: true,
    index: true,
  },
  invoice: {
    type: Schema.Types.ObjectId,
    ref: "Invoice",
  },
  status: {
    type: String,
    enum: Object.values(CycleStatus),
    required: true,
  },
  paymentType: {
    type: String,
    enum: Object.values(CyclePaymentType),
    required: true,
  },
  startedAt: {
    type: Date,
    required: true,
  },
  endedAt: {
    type: Date,
  },
});

// Apply data retention plugin
schema.plugin(applyDataRetentionPlugin, {
  retentionDays: 30,
});

export type Cycle = InferSchemaType<typeof schema>;
export const Cycle = model("Cycle", schema);