import { Product } from "../models/product";
import type {
  CreateProductPayload,
  UpdateProductPayload,
  GetProductsQueryPayload,
} from "../schemas/product";
import type { ServiceResponse } from "../interfaces/response";
import {
  ProductNotFoundError,
  ProductAlreadyExistsError,
} from "../errors/product";
import { normalizePagination, buildPaginationMeta } from "../utils/pagination";
import { isSoftDeletable } from "../utils/softDelete";
import { toErrorMessage } from "../utils/errors";
import { resyncVariantIdsForProduct } from "../utils/idSync";

/**
 * Create a new product
 */
export async function createProduct(
  payload: CreateProductPayload,
): Promise<ServiceResponse> {
  try {
    if (payload.name) {
      const existing = await Product.findOne({ name: payload.name });
      if (existing) {
        return {
          status: 400,
          message: new ProductAlreadyExistsError(existing.id).message,
        };
      }
    }
    const product = await Product.create(payload);
    return {
      status: 201,
      message: "Product created successfully",
      data: { product },
    };
  } catch (error) {
    return {
      status: 400,
      message: toErrorMessage(error, "Failed to create product"),
    };
  }
}

/**
 * Get all products
 */
export async function getProducts(
  query?: GetProductsQueryPayload,
): Promise<ServiceResponse> {
  try {
    const pagination = normalizePagination(query, {
      defaultSort: "-createdAt",
    });
    const filter: Record<string, unknown> = {};

    if (query?.filter) {
      filter.$or = [
        { name: { $regex: query.filter, $options: "i" } },
        { description: { $regex: query.filter, $options: "i" } },
        { id: { $regex: query.filter, $options: "i" } },
      ];
    }

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort(pagination.sort)
        .skip(pagination.offset)
        .limit(pagination.limit),
      Product.countDocuments(filter),
    ]);

    return {
      status: 200,
      message: "Products fetched successfully",
      data: { products },
      meta: buildPaginationMeta(total, pagination),
    };
  } catch (error) {
    return {
      status: 500,
      message: toErrorMessage(error, "Failed to fetch products"),
    };
  }
}

/**
 * Get product by ID (supports both _id and human-readable id)
 */
export async function getProductById(id: string): Promise<ServiceResponse> {
  try {
    const product = await Product.findOne({
      $or: [{ _id: id }, { id }],
    });

    if (!product) {
      return {
        status: 404,
        message: new ProductNotFoundError(id).message,
      };
    }

    return {
      status: 200,
      message: "Product fetched successfully",
      data: { product },
    };
  } catch (error) {
    return {
      status: 500,
      message: toErrorMessage(error, "Failed to fetch product"),
    };
  }
}

/**
 * Update product
 */
export async function updateProduct(
  id: string,
  payload: UpdateProductPayload,
): Promise<ServiceResponse> {
  try {
    const product = await Product.findOne({
      $or: [{ _id: id }, { id }],
    });

    if (!product) {
      return {
        status: 404,
        message: new ProductNotFoundError(id).message,
      };
    }

    const previousId = product.id;

    if (payload.name !== undefined) product.name = payload.name;
    if (payload.description !== undefined)
      product.description = payload.description;
    if (payload.variantAttributeSchema !== undefined) {
      product.variantAttributeSchema = payload.variantAttributeSchema;
    }

    await product.save();

    if (product.id !== previousId) {
      await resyncVariantIdsForProduct(product);
    }

    return {
      status: 200,
      message: "Product updated successfully",
      data: { product },
    };
  } catch (error) {
    return {
      status: 400,
      message: toErrorMessage(error, "Failed to update product"),
    };
  }
}

/**
 * Delete product (soft delete)
 */
export async function deleteProduct(id: string): Promise<ServiceResponse> {
  try {
    const product = await Product.findOne({
      $or: [{ _id: id }, { id }],
    });

    if (!product) {
      return {
        status: 404,
        message: new ProductNotFoundError(id).message,
      };
    }

    if (isSoftDeletable(product)) {
      await product.softDelete();
    } else {
      await product.deleteOne();
    }

    return {
      status: 200,
      message: "Product deleted successfully",
    };
  } catch (error) {
    return {
      status: 500,
      message: toErrorMessage(error, "Failed to delete product"),
    };
  }
}

/**
 * Restore product
 */
export async function restoreProduct(id: string): Promise<ServiceResponse> {
  try {
    const product = await Product.findOne({
      $or: [{ _id: id }, { id }],
    });

    if (!product) {
      return {
        status: 404,
        message: new ProductNotFoundError(id).message,
      };
    }

    if (isSoftDeletable(product)) {
      await product.restore();
    }

    return {
      status: 200,
      message: "Product restored successfully",
      data: { product },
    };
  } catch (error) {
    return {
      status: 500,
      message: toErrorMessage(error, "Failed to restore product"),
    };
  }
}
