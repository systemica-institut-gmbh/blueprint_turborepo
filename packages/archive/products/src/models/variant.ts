import { model, Schema, type InferSchemaType } from "mongoose";
import { applyDataRetentionPlugin } from "@repo/plugins/data-retention";

import { buildVariantId } from "../utils/id";

const schema = new Schema({
  id: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  productId: {
    type: Schema.Types.ObjectId,
    ref: "Product",
    required: true,
    index: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  attributes: {
    type: Schema.Types.Mixed,
    default: {},
  },
  images: [
    {
      type: Schema.Types.ObjectId,
      ref: "File",
    },
  ],
  features: {
    type: [String],
    default: [],
  },
});

// Pre-save hook to generate or refresh ID
schema.pre("save", async function (next) {
  if (!this.isNew && !this.isModified("name")) {
    return next();
  }

    const Product = model("Product");
    const product = await Product.findById(this.productId);
    if (product) {
    this.id = buildVariantId(product.id, this.name);
  }
  next();
});

// Unique constraint on productId + name
schema.index({ productId: 1, name: 1 }, { unique: true });

// Apply data retention plugin
schema.plugin(applyDataRetentionPlugin, {
  retentionDays: 30,
  cascadeDelete: async (variantId) => {
    const Plan = model("Plan");
    await Plan.deleteMany({ variantId });
  },
});

export type Variant = InferSchemaType<typeof schema>;
export const Variant = model("Variant", schema);
