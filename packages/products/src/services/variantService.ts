import { Variant } from "../models/variant";
import { File as FileModel, FileProvider } from "@repo/file-storage";
import type { File as FileDoc } from "@repo/file-storage";
import {
  uploadFileBufferProcessor,
  deleteFileProcessor,
} from "@repo/file-storage";
import type {
  CreateVariantPayload,
  UpdateVariantPayload,
} from "../schemas/variant";
import { v4 as uuidv4 } from "uuid";

export const createVariant = async (
  payload: CreateVariantPayload,
  images?: File[]
) => {
  const { productId, name, attributes, features } = payload;

  // Handle image uploads if provided
  const imageIds: (typeof FileModel.prototype._id)[] = [];
  if (images && images.length > 0) {
    for (const image of images) {
      const arrayBuffer = await image.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const pathname = `products/variants/${uuidv4()}`;
      const path = await uploadFileBufferProcessor(buffer, pathname);

      const file = await FileModel.create({
        uploader: null, // System upload
        uploaderModel: "User",
        provider: FileProvider.BUNNY,
        type: "variant-image",
        mimetype: image.type,
        size: image.size,
        path,
        filename: image.name.replace(/\.\w+$/gi, ""),
      });

      imageIds.push(file._id);
    }
  }

  const variant = await Variant.create({
    productId,
    name,
    attributes,
    features,
    images: imageIds,
  });

  return variant;
};

export const updateVariant = async (
  id: string,
  payload: UpdateVariantPayload,
  images?: File[]
) => {
  const variant = await Variant.findById(id).populate<{
    images: FileDoc[];
  }>("images");
  if (!variant) throw new Error("Variant not found");

  const { name, attributes, features } = payload;
  const updateData: Record<string, unknown> = {};

  if (name) updateData.name = name;
  if (attributes) updateData.attributes = attributes;
  if (features) updateData.features = features;

  // Handle new images if provided
  if (images && images.length > 0) {
    // Delete old images
    if (variant.images && variant.images.length > 0) {
      for (const img of variant.images) {
        await deleteFileProcessor(img.path);
        await FileModel.findByIdAndDelete(img._id);
      }
    }

    // Upload new images
    const imageIds: (typeof FileModel.prototype._id)[] = [];
    for (const image of images) {
      const arrayBuffer = await image.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const pathname = `products/variants/${uuidv4()}`;
      const path = await uploadFileBufferProcessor(buffer, pathname);

      const file = await FileModel.create({
        uploader: null,
        uploaderModel: "User",
        provider: FileProvider.BUNNY,
        type: "variant-image",
        mimetype: image.type,
        size: image.size,
        path,
        filename: image.name.replace(/\.\w+$/gi, ""),
      });

      imageIds.push(file._id);
    }

    updateData.images = imageIds;
  }

  const updated = await Variant.findByIdAndUpdate(id, updateData, {
    new: true,
  });
  return updated;
};

export const getVariantById = async (id: string) => {
  const variant = await Variant.findOne({
    $or: [{ _id: id }, { id }],
  }).populate("images");
  return variant;
};

export const getVariantsByProduct = async (productId: string) => {
  const variants = await Variant.find({ productId }).populate("images");
  return variants;
};

export const deleteVariant = async (id: string) => {
  const variant = await Variant.findById(id);
  if (!variant) throw new Error("Variant not found");

  // Use soft delete from plugin
  await (variant as unknown as { softDelete: () => Promise<void> }).softDelete();
};

export const restoreVariant = async (id: string) => {
  const variant = await Variant.findById(id);
  if (!variant) throw new Error("Variant not found");

  // Use restore from plugin
  await (variant as unknown as { restore: () => Promise<void> }).restore();
};