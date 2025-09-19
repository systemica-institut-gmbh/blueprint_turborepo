import { model, Schema, type InferSchemaType } from "mongoose";

export enum BillingProfileStatusEnum {
  PENDING = "Pending",
  ACTIVE = "Active",
  HOLD = "Hold",
  CANCELLED = "Cancelled",
}

export enum PaymentMethodEnum {
  MOLLIE = "Mollie",
  BANK_TRANSFER = "Bank Transfer",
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
      required: true,
      ref: "Tier",
    },
    currentCycle: {
      type: Schema.Types.ObjectId,
      ref: "Cycle",
    },
    status: {
      type: String,
      enum: BillingProfileStatusEnum,
      default: BillingProfileStatusEnum.ACTIVE,
    },
    requestForCancellation: {
      type: Boolean,
      default: false,
    },
    referral: {
      referredBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
      isUsed: {
        type: Boolean,
      },
    },
    paymentMethod: {
      type: String,
      enum: PaymentMethodEnum,
    },
    mandateId: {
      type: String,
    },
    customerId: {
      type: String,
    },
    invoiceAddress: {
      type: {
        name: { type: String, required: true },
        companyName: { type: String },
        streetAddress: { type: String, required: true },
        postalCode: { type: String, required: true },
        location: { type: String, required: true },
        country: { type: String, required: true },
      },
    },
  },
  { timestamps: true },
);

export type BillingProfile = InferSchemaType<typeof schema>;

export const BillingProfile = model("BillingProfile", schema);
