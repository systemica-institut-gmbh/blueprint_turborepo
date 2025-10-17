import { Product } from "../models/product";
import type {
  CreateProductPayload,
  UpdateProductPayload,
} from "../schemas/product";

export const createProduct = async (payload: CreateProductPayload) => {
  // Removed: image upload logic (moved to variantService)
  const product = await Product.create(payload);
  return product;
};

export const updateProduct = async (
  id: string,
  payload: UpdateProductPayload
) => {
  // Removed: image handling (moved to variantService)
  const product = await Product.findByIdAndUpdate(id, payload, { new: true });
  return product;
};

export const getProductById = async (id: string) => {
  const product = await Product.findOne({
    $or: [{ _id: id }, { id }],
  });
  return product;
};

export const getAllProducts = async () => {
  const products = await Product.find();
  return products;
};

export const deleteProduct = async (id: string) => {
  const product = await Product.findById(id);
  if (!product) throw new Error("Product not found");
  
  // Use soft delete from plugin
  await (product as any).softDelete();
};

export const restoreProduct = async (id: string) => {
  const product = await Product.findById(id);
  if (!product) throw new Error("Product not found");
  
  // Use restore from plugin
  await (product as any).restore();
};