import { model, Schema, type InferSchemaType } from "mongoose";

const schema = new Schema(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
    },
    tier: { type: Schema.Types.ObjectId, ref: "Tier" },
    price: { type: Number, required: true },
    extendedPrice: { type: Number },
    cycles: { type: Number },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
  },
  { timestamps: true },
);

export type Price = InferSchemaType<typeof schema> & {
  _id: Schema.Types.ObjectId;
};

export const Price = model("Price", schema);
