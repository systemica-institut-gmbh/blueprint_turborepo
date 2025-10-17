import { model, Schema, type InferSchemaType } from "mongoose";
import { applyDataRetentionPlugin } from "@repo/plugins/data-retention";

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
  images: [{
    type: Schema.Types.ObjectId,
    ref: "File",
  }],
  features: {
    type: [String],
    default: [],
  },
});

// Pre-save hook to generate ID
schema.pre("save", async function (next) {
  if (this.isNew && !this.id) {
    const Product = model("Product");
    const product = await Product.findById(this.productId);
    if (product) {
      const productId = (product as any).id;
      const variantSlug = this.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      this.id = `${productId}-${variantSlug}`;
    }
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