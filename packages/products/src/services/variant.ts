import { Variant } from "../models/variant";
import { Product } from "../models/product";
import {
  createFileFromBuffer,
  deleteFileById,
  type FileDoc,
} from "@repo/files";
import type {
  CreateVariantPayload,
  UpdateVariantPayload,
  GetVariantsQueryPayload,
} from "../schemas/variant";
import type { ServiceResponse } from "../interfaces/response";
import { v4 as uuidv4 } from "uuid";
import { ProductNotFoundError, VariantNotFoundError } from "../errors/product";
import { normalizePagination, buildPaginationMeta } from "../utils/pagination";
import { isSoftDeletable } from "../utils/softDelete";
import { toErrorMessage } from "../utils/errors";
import {
  validateVariantAttributes,
  type VariantAttributeSchema,
} from "../utils/validation";
import { resyncPlanIdsForVariant } from "../utils/idSync";

type UploadableFile = {
  arrayBuffer: () => Promise<ArrayBuffer>;
  type: string;
  size: number;
  name: string;
};

async function resolveProductId(identifier: string) {
  return Product.findOne({
    $or: [{ _id: identifier }, { id: identifier }],
  });
}

async function uploadImages(images: UploadableFile[] = []) {
  if (!images.length) return [];

  const files = await Promise.all(
    images.map(async (image) => {
      const buffer = Buffer.from(await image.arrayBuffer());
      const { file } = await createFileFromBuffer({
        buffer,
        mime: image.type || "application/octet-stream",
        type: "variant-image",
        fileName: image.name,
        targetPath: buildVariantTargetPath(image),
        metadata: { source: "products" },
      });
      return file;
    }),
  );

  return files.map((f) => f._id);
}

async function deleteImages(images: FileDoc[] = []) {
  await Promise.all(
    images.map((image) => deleteFileById(image._id.toString())),
  );
}

/**
 * Create a new variant
 */
export async function createVariant(
  payload: CreateVariantPayload,
  images?: UploadableFile[],
): Promise<ServiceResponse> {
  try {
    const product = await resolveProductId(payload.productId);
    if (!product) {
      return {
        status: 404,
        message: new ProductNotFoundError(payload.productId).message,
      };
    }

    const schema = product.variantAttributeSchema as
      | VariantAttributeSchema
      | undefined;
    const validation = validateVariantAttributes(
      payload.attributes ?? {},
      schema,
    );

    const imageIds = await uploadImages(images);

    const variant = await Variant.create({
      productId: product._id,
      name: payload.name,
      attributes: payload.attributes,
      features: payload.features,
      images: imageIds,
    });

    const response: ServiceResponse = {
      status: 201,
      message: "Variant created successfully",
      data: { variant },
    };
    if (validation.warnings.length) {
      response.meta = { warnings: validation.warnings };
    }

    return response;
  } catch (error) {
    return {
      status: 400,
      message: toErrorMessage(error, "Failed to create variant"),
    };
  }
}

/**
 * Get variants (optionally filtered by productId)
 */
export async function getVariants(
  query?: GetVariantsQueryPayload,
): Promise<ServiceResponse> {
  try {
    const pagination = normalizePagination(query, {
      defaultSort: "-createdAt",
    });
    const filter: Record<string, unknown> = {};

    if (query?.productId) {
      const product = await resolveProductId(query.productId);
      if (!product) {
        return {
          status: 404,
          message: new ProductNotFoundError(query.productId).message,
        };
      }
      filter.productId = product._id;
    }

    const [variants, total] = await Promise.all([
      Variant.find(filter)
        .populate("images")
        .sort(pagination.sort)
        .skip(pagination.offset)
        .limit(pagination.limit),
      Variant.countDocuments(filter),
    ]);

    return {
      status: 200,
      message: "Variants fetched successfully",
      data: { variants },
      meta: buildPaginationMeta(total, pagination),
    };
  } catch (error) {
    return {
      status: 500,
      message: toErrorMessage(error, "Failed to fetch variants"),
    };
  }
}

/**
 * Get variant by ID (supports both _id and human-readable id)
 */
export async function getVariantById(id: string): Promise<ServiceResponse> {
  try {
    const variant = await Variant.findOne({
      $or: [{ _id: id }, { id }],
    }).populate("images");

    if (!variant) {
      return {
        status: 404,
        message: new VariantNotFoundError(id).message,
      };
    }

    return {
      status: 200,
      message: "Variant fetched successfully",
      data: { variant },
    };
  } catch (error) {
    return {
      status: 500,
      message: toErrorMessage(error, "Failed to fetch variant"),
    };
  }
}

function buildVariantTargetPath(file: UploadableFile): string {
  const extension = extractExtension(file.name) ?? guessExtension(file.type);
  const base = slugifyFilename(file.name);
  return extension
    ? `products/variants/${uuidv4()}-${base}.${extension}`
    : `products/variants/${uuidv4()}-${base}`;
}

function extractExtension(name: string): string | undefined {
  const match = name?.match(/\.([a-zA-Z0-9]+)$/);
  return match ? match[1]?.toLowerCase() : undefined;
}

function guessExtension(mime?: string): string | undefined {
  if (!mime) return undefined;
  if (mime.includes("png")) return "png";
  if (mime.includes("jpeg") || mime.includes("jpg")) return "jpg";
  if (mime.includes("webp")) return "webp";
  if (mime.includes("gif")) return "gif";
  return undefined;
}

function slugifyFilename(name: string): string {
  const base = name?.replace(/\.[^/.]+$/, "") ?? "image";
  return (
    base
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "image"
  );
}

/**
 * Update variant
 */
export async function updateVariant(
  id: string,
  payload: UpdateVariantPayload,
  images?: UploadableFile[],
): Promise<ServiceResponse> {
  try {
    const variant = await Variant.findOne({
      $or: [{ _id: id }, { id }],
    }).populate<{
      images: FileDoc[];
    }>("images");

    if (!variant) {
      return {
        status: 404,
        message: new VariantNotFoundError(id).message,
      };
    }

    const product = await Product.findById(variant.productId);
    if (!product) {
      return {
        status: 404,
        message: new ProductNotFoundError(String(variant.productId)).message,
      };
    }

    const previousId = variant.id;

    const { name, attributes, features } = payload;
    const updateData: Record<string, unknown> = {};

    if (name) updateData.name = name;
    if (attributes) updateData.attributes = attributes;
    if (features) updateData.features = features;

    // Handle new images if provided
    if (images && images.length > 0) {
      if (variant.images?.length) {
        await deleteImages(variant.images);
      }
      updateData.images = await uploadImages(images);
    }

    Object.assign(variant, updateData);
    await variant.save();

    if (variant.id !== previousId) {
      await resyncPlanIdsForVariant(variant);
    }

    const schema = product.variantAttributeSchema as
      | VariantAttributeSchema
      | undefined;
    const variantAttributes =
      (variant.attributes as Record<string, unknown>) ?? {};
    const validation = validateVariantAttributes(variantAttributes, schema);

    const response: ServiceResponse = {
      status: 200,
      message: "Variant updated successfully",
      data: { variant },
    };
    if (validation.warnings.length) {
      response.meta = { warnings: validation.warnings };
    }

    return response;
  } catch (error) {
    return {
      status: 400,
      message: toErrorMessage(error, "Failed to update variant"),
    };
  }
}

/**
 * Delete variant (soft delete)
 */
export async function deleteVariant(id: string): Promise<ServiceResponse> {
  try {
    const variant = await Variant.findOne({
      $or: [{ _id: id }, { id }],
    });

    if (!variant) {
      return {
        status: 404,
        message: new VariantNotFoundError(id).message,
      };
    }

    if (isSoftDeletable(variant)) {
      await variant.softDelete();
    } else {
      await variant.deleteOne();
    }

    return {
      status: 200,
      message: "Variant deleted successfully",
    };
  } catch (error) {
    return {
      status: 500,
      message: toErrorMessage(error, "Failed to delete variant"),
    };
  }
}

/**
 * Restore variant
 */
export async function restoreVariant(id: string): Promise<ServiceResponse> {
  try {
    const variant = await Variant.findOne({
      $or: [{ _id: id }, { id }],
    });

    if (!variant) {
      return {
        status: 404,
        message: new VariantNotFoundError(id).message,
      };
    }

    if (isSoftDeletable(variant)) {
      await variant.restore();
    }

    return {
      status: 200,
      message: "Variant restored successfully",
      data: { variant },
    };
  } catch (error) {
    return {
      status: 500,
      message: toErrorMessage(error, "Failed to restore variant"),
    };
  }
}
