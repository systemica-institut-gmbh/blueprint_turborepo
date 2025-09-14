import { model, Schema, type InferSchemaType } from "mongoose";
import { ProductTypeEnum } from "./product";
import { feature } from "./feature";

const schema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    type: {
      type: String,
      enum: ProductTypeEnum,
      required: true,
    },
    name: { type: String, required: true },
    description: { type: String },
    haveTag: { type: Boolean, default: false },
    tag: { type: String },
    features: { type: [feature], default: [] },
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
          foreignField: "tier",
        },
      },
    },
  },
);

export type Tier = InferSchemaType<typeof schema> & {
  _id: Schema.Types.ObjectId;
};

export const Tier = model("Tier", schema);
