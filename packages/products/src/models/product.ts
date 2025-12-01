import { model, Schema, type InferSchemaType } from "mongoose";
import { applyDataRetentionPlugin } from "@repo/plugins/data-retention";

import { buildProductId } from "../utils/id";

const schema = new Schema({
  id: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  variantAttributeSchema: {
    type: Schema.Types.Mixed,
    default: {},
  },
});

// Pre-save hook to generate or refresh ID from name
schema.pre("save", function (next) {
  if (this.isNew || this.isModified("name")) {
    this.id = buildProductId(this.name);
  }
  next();
});

// Apply data retention plugin
schema.plugin(applyDataRetentionPlugin, {
  retentionDays: 30,
  cascadeDelete: async (productId) => {
    const Variant = model("Variant");
    await Variant.deleteMany({ productId });
  },
});

export type Product = InferSchemaType<typeof schema>;
export const Product = model("Product", schema);
