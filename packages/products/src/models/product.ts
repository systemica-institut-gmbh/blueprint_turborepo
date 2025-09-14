import { model, Schema, type InferSchemaType } from "mongoose";
import { feature } from "./feature";

export enum ProductTypeEnum {
  SUBSCRIPTION = "Subscription",
  ADHOC = "Ad Hoc",
  POSTPAID = "Postpaid",
}

export enum VariantTypeEnum {
  CYCLE = "Cycle Based",
}

const schema = new Schema(
  {
    name: {
      type: String,
      required: true,
    },
    description: {
      type: String,
    },
    type: {
      type: String,
      enum: ProductTypeEnum,
      required: true,
    },
    image: {
      type: Schema.Types.ObjectId,
      ref: "File",
    },
    variant: {
      type: String,
      enum: VariantTypeEnum,
      required: function (this: { type: ProductTypeEnum }) {
        return this.type !== ProductTypeEnum.ADHOC;
      },
    },
    features: {
      type: [feature],
    },
    isShippable: {
      type: Boolean,
    },
    vat: {
      type: Number,
      min: 0,
      max: 100,
    },
    trialPeriod: {
      type: Number,
      min: -1,
    },
    withdrawalPeriod: {
      type: Number,
      min: -1,
    },
    withdrawalCost: {
      type: Number,
      default: 0,
    },
    cancellationPeriod: {
      type: Number,
      min: -1,
    },
    cancellationCost: {
      type: Number,
      default: 0,
    },
    status: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    virtuals: {
      prices: {
        options: {
          ref: "Price",
          localField: "_id",
          foreignField: "product",
        },
      },
      tiers: {
        options: {
          ref: "Tier",
          localField: "_id",
          foreignField: "product",
        },
      },
    },
  },
);

export type Product = InferSchemaType<typeof schema> & {
  _id: Schema.Types.ObjectId;
};

export const Product = model("Product", schema);
