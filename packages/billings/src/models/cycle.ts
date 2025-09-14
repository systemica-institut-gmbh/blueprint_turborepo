import { model, Schema, type InferSchemaType } from "mongoose";

export enum CycleStatusEnum {
  PENDING = "Pending",
  ACTIVE = "Active",
  EXPIRED = "Expired",
  HOLD = "Hold",
  CANCELLED = "Cancelled",
}

export enum CyclePaymentTypeEnum {
  PAID = "Paid",
  FREE = "Free",
}

const schema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    product: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "Product",
    },
    tier: {
      type: Schema.Types.ObjectId,
      ref: "Tier",
    },
    billingProfile: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "BillingProfile",
    },
    invoice: {
      type: Schema.Types.ObjectId,
      ref: "Invoice",
    },
    status: {
      type: String,
      enum: CycleStatusEnum,
      default: CycleStatusEnum.ACTIVE,
    },
    paymentType: {
      type: String,
      enum: CyclePaymentTypeEnum,
      default: CyclePaymentTypeEnum.PAID,
    },
    startedAt: { type: Date, required: true },
    endedAt: { type: Date },
  },
  { timestamps: true },
);

export type Cycle = InferSchemaType<typeof schema>;

export const Cycle = model("Cycle", schema);
