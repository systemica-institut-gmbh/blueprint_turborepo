import fs from "fs/promises";

import { Product } from "../models/product";
import { Price } from "../models/price";
import { Tier } from "../models/tier";
import { BillingProfile } from "../models/billingProfile";
import { Cycle } from "../models/cycle";

import {
  IPrice,
  IProduct,
  ITier,
  ProductTypeEnum,
} from "@blueprint/shared/interfaces/product/productInterface";
import { BillingProfileStatusEnum } from "@blueprint/shared/interfaces/billingProfile/billingProfileInterface";

import { getPrice } from "@blueprint/shared/utils/product/getPrice";
import { upsertPrice } from "@blueprint/shared/utils/product/upsertPrice";
import { FilterQuery, Types } from "mongoose";
import { CycleStatusEnum } from "@blueprint/shared/interfaces/cycle/cycleInterface";
import { Asset } from "@blueprint/shared/models/asset/assetModel";
import { uploadFileProcessor } from "@blueprint/shared/processors/file/uploadFileProcessor";
import {
  AssetProvider,
  IAsset,
} from "@blueprint/shared/interfaces/asset/assetInterface";

/**
 * Creates a new product.
 *
 * @async
 * @function createProductService
 * @param {IProduct} payload - The product details to create.
 * @returns {Promise<ServiceResponse>} The result of the creation operation, including the created product details or an error message.
 */
export const createProductService = async (
  payload: IProduct,
  image: Express.Multer.File,
  req: Request
): Promise<ServiceResponse> => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const user = req.user;
    let asset: IAsset | undefined;

    // if (image) {
    //   const { path: localFilePath, filename } = image;
    //   const bunnyFilename = "products/images/" + filename;

    //   const path = await uploadFileProcessor(localFilePath, bunnyFilename);

    //   await fs.stat(localFilePath);

    //   asset = (
    //     await Asset.create(
    //       [
    //         {
    //           uploader: user?.userId,
    //           provider: AssetProvider.BUNNY,
    //           type: "product",
    //           mimetype: image.mimetype,
    //           size: image.size,
    //           path,
    //           filename: filename.replace(/.\w+$/gi, ""), // remove the extension from the filename
    //         },
    //       ],
    //       { session }
    //     )
    //   )[0];
    // }

    if (payload.type !== ProductTypeEnum.ADHOC) {
      delete payload?.prices;
      delete payload?.isShippable;
      delete payload?.withdrawalCost;
      delete payload?.withdrawalPeriod;

      const { tiers, ...productPayload } = payload;

      const product = await Product.create(
        [
          {
            ...productPayload,
            ...(asset?._id ? { image: asset?._id } : {}),
          },
        ],
        { session }
      );

      for (const tier of tiers || []) {
        const { prices, ...tierPayload } = tier;

        const updatedTier = await Tier.create(
          [{ ...tierPayload, product: product?.[0]?._id }],
          { session }
        );

        if (updatedTier?.length) {
          const updatedPrices = prices?.map((price) => {
            return {
              ...price,
              tier: updatedTier?.[0]?._id,
            };
          });

          if (updatedPrices?.length) {
            await Price.create(updatedPrices, { session, ordered: true });
          }
        }
      }
    } else {
      delete payload?.tiers;
      delete payload?.cancellationCost;
      delete payload?.cancellationPeriod;
      delete payload?.trialPeriod;

      const { prices, ...productPayload } = payload;

      const product = await Product.create(
        [{ ...productPayload, ...(asset?._id ? { image: asset?._id } : {}) }],
        { session }
      );

      const updatedPrices = prices?.map((price) => {
        delete price?.cycles;
        return {
          ...price,
          product: product?.[0]?._id,
        };
      });

      if (updatedPrices && updatedPrices.length > 0) {
        await Price.create(updatedPrices, { session, ordered: true });
      }
    }

    await session.commitTransaction();

    return {
      status: 201,
      message: "Product created successfully",
    };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    if (image) await fs.unlink(image.path);
    await session.endSession();
  }
};

/**
 * Retrieves a paginated list of products.
 *
 * @async
 * @param {number} page - The page number to retrieve.
 * @param {number} limit - The number of items per page.
 * @returns {Promise<Object>} The result of the retrieval operation, including
 * the list of products, current page, total pages, and total number of products.
 */

export const getAllProductsService = async (
  page: number,
  limit: number,
  filter: {
    mask: boolean;
    search: string;
    status: boolean[];
    type: ProductTypeEnum[];
  },
  req: Request
): Promise<ServiceResponse> => {
  try {
    const user = req.user;
    const filterQuery: FilterQuery<IProduct> = {};

    if (filter?.search) {
      filterQuery.$or = [
        { name: { $regex: filter?.search, $options: "i" } },
        { description: { $regex: filter?.search, $options: "i" } },
        { "tiers.name": { $regex: filter?.search, $options: "i" } },
        { "tiers.description": { $regex: filter?.search, $options: "i" } },
      ];
    }

    if (filter?.status && filter?.status.length > 0) {
      filterQuery.status = { $in: filter?.status };
    }

    if (filter?.type && filter?.type.length > 0) {
      filterQuery.type = { $in: filter?.type };
    }

    if (filter?.mask || !/1|2/.test(user?.userRole?.toString() || "")) {
      filterQuery.status = true;
    }

    const products = await Product.find(filterQuery)
      .populate([
        {
          path: "tiers",
          populate: [{ path: "prices" }],
        },
        { path: "prices" },
      ])
      .skip((page - 1) * limit)
      .limit(limit);
    if (filter?.mask || !/1|2/.test(user?.userRole?.toString() || "")) {
      // Add isPurchased field & update price based on used cycles
      const plans = await Promise.all(
        products?.map(async (product) => {
          const billingProfile = await BillingProfile.findOne({
            user: user?.userId,
            product: product?._id,
          });
          const currentlySubscribed =
            billingProfile?.status === BillingProfileStatusEnum.PENDING ||
            billingProfile?.status === BillingProfileStatusEnum.ACTIVE ||
            billingProfile?.status === BillingProfileStatusEnum.HOLD;

          let isFreeTrialAvailable = false;
          const _product = product?.toObject();

          // Adhoc product
          if (product.type === ProductTypeEnum.ADHOC) {
            const cycles = await Cycle.find({
              user: user?.userId,
              billingProfile: billingProfile?._id,
              status: CycleStatusEnum.EXPIRED,
            }).countDocuments();
            const { price } = getPrice({
              prices: product?.prices || [],
              cycles,
            });

            if (
              product?.trialPeriod &&
              product?.trialPeriod > 0 &&
              !billingProfile
            ) {
              isFreeTrialAvailable = true;
            }

            if (product?.trialPeriod === -1) {
              isFreeTrialAvailable = true;
            }

            delete _product?.tiers;
            delete _product?.prices;
            return {
              currentlySubscribed,
              isFreeTrialAvailable,
              ..._product,
              price,
            };
          }
          // Subscription & Postpaid product
          else {
            const cycles = await Cycle.find({
              user: user?.userId,
              billingProfile: billingProfile?._id,
              status: CycleStatusEnum.EXPIRED,
            }).countDocuments();
            const tiers = [];
            for (const tier of product?.tiers || []) {
              const { price } = getPrice({
                prices: tier?.prices || [],
                cycles,
              });
              const _tier = tier?.toObject();

              const isRunning =
                billingProfile?.status !== BillingProfileStatusEnum.CANCELLED &&
                billingProfile?.tier?.equals(tier?._id as Types.ObjectId);

              const isPending = !!(await BillingProfile.exists({
                user: user?.userId,
                tier: tier?._id,
                status: BillingProfileStatusEnum.PENDING,
              }));

              if (
                product?.trialPeriod &&
                product?.trialPeriod > 0 &&
                !billingProfile
              ) {
                isFreeTrialAvailable = true;
              }

              if (product?.trialPeriod === -1) {
                isFreeTrialAvailable = true;
              }

              delete _tier?.prices;
              tiers.push({
                ..._tier,
                isFreeTrialAvailable,
                price,
                isRunning,
                isPending,
              });
            }
            delete _product?.prices;
            return {
              currentlySubscribed,
              ..._product,
              tiers,
            };
          }
        })
      );
      return {
        status: 200,
        message: "Plans fetched successfully",
        plans,
        meta: {
          pagination: {
            limit,
            page,
          },
        },
      };
    } else {
      return {
        status: 200,
        message: "Products fetched successfully",
        products,
        meta: {
          pagination: {
            limit,
            page,
          },
        },
      };
    }
  } catch (error) {
    throw error;
  }
};

/**
 * Retrieves a product by its ID.
 *
 * @async
 * @function getProductByIdService
 * @param {string} id - The ID of the product to retrieve.
 * @returns {Promise<ServiceResponse>} The result of the retrieval operation, including the product data.
 */
export const getProductByIdService = async (
  id: string,
  mask: boolean,
  req: Request
): Promise<ServiceResponse> => {
  try {
    const user = req.user;
    const product = await Product.findById(id).populate([
      {
        path: "tiers",
        populate: [{ path: "prices" }],
      },
      { path: "prices" },
    ]);

    if (!product) {
      return {
        message: "Product not found",
        status: 404,
      };
    }

    if (mask || !/1|2/.test(user?.userRole?.toString() || "")) {
      // Fetch billing profile
      const billingProfile = await BillingProfile.findOne({
        user: user?.userId,
        product: product?._id,
        status: {
          $in: [
            BillingProfileStatusEnum.PENDING,
            BillingProfileStatusEnum.ACTIVE,
            BillingProfileStatusEnum.HOLD,
          ],
        },
      });
      const currentlySubscribed = !!billingProfile;
      const cycles = await Cycle.find({
        user: user?.userId,
        billingProfile: billingProfile?._id,
      }).countDocuments();
      const plan = product?.toObject() as unknown as Omit<IProduct, "tiers"> & {
        tiers: ITier & {
          price: number;
        };
        currentlySubscribed: boolean;
        price?: number;
        vat?: number;
      };
      if (product?.type === ProductTypeEnum.ADHOC) {
        const { price } = getPrice({
          prices: product?.prices || [],
          cycles,
        });
        plan.price = price;
        delete plan?.prices;
      } else {
        const tiers = product?.tiers?.map((tier) => {
          const { price } = getPrice({
            prices: tier?.prices || [],
            cycles,
          });
          return {
            ...tier,
            price,
          };
        });
        plan.tiers = tiers as unknown as ITier & {
          price: number;
        };
        delete plan?.prices;
      }
      plan.currentlySubscribed = currentlySubscribed;

      return {
        status: 200,
        message: "Plan fetched successfully",
        plan,
      };
    } else {
      return {
        status: 200,
        message: "Product fetched successfully",
        product,
      };
    }
  } catch (error) {
    throw error;
  }
};

export const getTierByIdService = async (
  id: string,
  mask: boolean,
  req: Request
): Promise<ServiceResponse> => {
  try {
    const tier = await Tier.findById(id).populate<{
      product: IProduct;
      prices: IPrice[];
    }>([{ path: "product" }, { path: "prices" }]);
    if (!tier) {
      return {
        message: "Tier not found",
        status: 404,
      };
    }

    const user = req.user;

    if (mask || !/1|2/.test(user?.userRole?.toString() || "")) {
      const billingProfile = await BillingProfile.findOne({
        user: user?.userId,
        product: tier?.product?._id,
      });

      let isFreeTrialAvailable = false;
      if (
        tier?.product?.trialPeriod &&
        tier?.product?.trialPeriod > 0 &&
        !billingProfile
      ) {
        isFreeTrialAvailable = true;
      }

      const currentlySubscribed =
        !!billingProfile &&
        billingProfile.status !== BillingProfileStatusEnum.CANCELLED;

      const isRunning =
        billingProfile?.status !== BillingProfileStatusEnum.CANCELLED &&
        billingProfile?.tier?.equals(tier?._id as Types.ObjectId);

      const isPending = !!(await BillingProfile.exists({
        user: user?.userId,
        tier: tier?._id,
        status: BillingProfileStatusEnum.PENDING,
      }));

      if (tier?.product?.trialPeriod === -1) {
        isFreeTrialAvailable = true;
      }

      const cycles = await Cycle.find({
        user: user?.userId,
        billingProfile: billingProfile?._id,
      }).countDocuments();
      const { price } = getPrice({
        prices: tier?.prices || [],
        cycles,
      });

      const _tier = tier?.toObject();
      delete (_tier as any)?.prices;

      return {
        status: 200,
        message: "Tier fetched successfully",
        tier: {
          ..._tier,
          price,
          currentlySubscribed,
          isRunning,
          isPending,
          isFreeTrialAvailable,
        },
      };
    }

    return {
      status: 200,
      message: "Tier fetched successfully",
      tier,
    };
  } catch (error) {
    throw error;
  }
};
/**
 * Updates a product by its ID with the provided details.
 *
 * @async
 * @function updateProductService
 * @param {string} productId - The ID of the product to update.
 * @param {Partial<IProduct>} payload - The partial product details to update.
 * @returns {Promise<ServiceResponse>} The result of the update operation, including status, message, and possibly the updated product data.
 *
 * @throws {Error} - Throws an error if the update operation fails.
 */

export const updateProductService = async (
  productId: string,
  payload: Partial<IProduct>,
  productImage: Express.Multer.File,
  req: Request
): Promise<ServiceResponse> => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const user = req.user;
    let asset: IAsset | undefined;

    if (productImage) {
      const { path: localFilePath, filename } = productImage;
      const bunnyFilename = "products/productImage/" + filename;

      const path = await uploadFileProcessor(localFilePath, bunnyFilename);

      await fs.stat(localFilePath);

      asset = await Asset.create({
        uploader: user?.userId,
        provider: AssetProvider.BUNNY,
        type: "productImage",
        mimetype: productImage.mimetype,
        size: productImage.size,
        path,
        filename: filename.replace(/.\w+$/gi, ""),
      });
    }

    const existingProduct = await Product.findById(productId);
    if (!existingProduct) {
      await session.abortTransaction();
      return {
        status: 404,
        message: "Product not found",
      };
    }

    if (payload.type !== existingProduct?.type) {
      await session.abortTransaction();
      return {
        status: 400,
        message: "Product type cannot be changed",
      };
    }

    if (payload.type === ProductTypeEnum.ADHOC) {
      delete payload?.tiers;
      delete payload?.cancellationCost;
      delete payload?.cancellationPeriod;
      delete payload?.trialPeriod;

      const { prices, ...productPayload } = payload;

      const updatedProduct = await Product.findByIdAndUpdate(
        productId,
        { ...productPayload, image: asset?._id },
        { session, new: true }
      ).populate<{ prices: IPrice[] }>([{ path: "prices" }]);

      if (prices?.length) {
        await upsertPrice({
          type: ProductTypeEnum.ADHOC,
          product: updatedProduct as IProduct,
          prices,
          session,
        });
      }
    } else {
      delete payload?.prices;
      delete payload?.features;

      if (payload.type === ProductTypeEnum.POSTPAID) {
        delete payload?.cancellationCost;
        delete payload?.cancellationPeriod;
        delete payload?.withdrawalCost;
        delete payload?.withdrawalPeriod;
      } else {
        delete payload?.withdrawalCost;
        delete payload?.withdrawalPeriod;
      }

      const { tiers, ...productPayload } = payload;

      const updatedProduct = await Product.findByIdAndUpdate(
        productId,
        { ...productPayload, image: asset?._id },
        { session, new: true }
      ).populate<{ tiers: ITier[] }>([
        { path: "tiers", populate: { path: "prices" } },
      ]);

      if (tiers?.length) {
        const existingTiers = updatedProduct?.tiers || [];

        if (tiers.length <= existingTiers.length) {
          const updatedTiers = tiers.map((tier, index) => {
            return {
              ...tier,
              _id: existingTiers[index]?._id,
            };
          });

          for (const tier of updatedTiers) {
            const { prices, ...tierPayload } = tier;

            await Tier.findOneAndUpdate({ _id: tier._id }, tierPayload, {
              session,
            });

            console.log({ tier, prices });

            if (prices?.length) {
              await upsertPrice({
                type: payload?.type,
                tier: tier as ITier,
                prices,
                session,
              });
            }
          }

          const extraTiersLength = existingTiers.length - tiers.length;

          if (extraTiersLength > 0) {
            await Tier.deleteMany(
              {
                _id: {
                  $in: existingTiers.slice(tiers.length).map((t) => t._id),
                },
              },
              { session }
            );

            await Price.deleteMany({
              tier: {
                $in: existingTiers.slice(tiers.length).map((t) => t._id),
              },
            });
          }
        } else {
          let i = 0;

          for (const tier of tiers) {
            const { prices, ...tierPayload } = tier;

            const updatedTier = await Tier.findOneAndUpdate(
              {
                _id: existingTiers?.[i]?._id || new Types.ObjectId(),
                product: updatedProduct?._id,
              },
              tierPayload,
              { session, upsert: true, new: true }
            ).populate<{ prices: IPrice[] }>([{ path: "prices" }]);

            if (prices?.length) {
              await upsertPrice({
                type: ProductTypeEnum.SUBSCRIPTION,
                tier: updatedTier as ITier,
                prices,
                session,
              });
            }
            i++;
          }
        }
      }
    }

    await session.commitTransaction();

    return {
      status: 200,
      message: "Product updated successfully",
    };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    await session.endSession();
  }
};

/**
 * Deletes a product by its ID.
 *
 * @async
 * @function deleteProductService
 * @param {string} id - The ID of the product to delete.
 * @returns {Promise<ServiceResponse>} The result of the delete operation, containing the status and message.
 *
 * @throws {Error} - Throws an error if the delete operation fails.
 */

export const deleteProductService = async (
  id: string
): Promise<ServiceResponse> => {
  try {
    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      return {
        message: "Product not found with the given id",
        status: 400,
      };
    }
    return {
      status: 200,
      message: "Product deleted successfully",
      data: product,
    };
  } catch (error) {
    throw error;
  }
};
