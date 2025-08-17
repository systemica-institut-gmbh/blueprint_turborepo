import { z } from "zod";
import { ProductTypeEnum, VariantTypeEnum } from "../models/product";
import { Types } from "mongoose";
import { discountSchema } from "./discount";

const featureSchema = z.object({
  name: z.string().nonempty({ message: "Feature name is required." }),
  subFeatures: z.array(z.string()).optional(),
});

export const priceSchema = z.object({
  price: z.number().nonnegative({ message: "Must be a non-negative number" }),
  extendedPrice: z
    .number()
    .nonnegative({ message: "Must be a non-negative number" }),
  discount: discountSchema.optional(),
  cycles: z.number().nonnegative({ message: "Must be a non-negative number" }),
  startDate: z.iso.datetime().optional(),
  endDate: z.iso.datetime().optional(),
});

export const tierSchema = z
  .object({
    type: z.enum(ProductTypeEnum, {
      message: "Product type is required.",
    }),
    name: z.string().nonempty({ message: "Variant name is required." }),
    description: z
      .string()
      .nonempty({ message: "Variant description is required." }),
    haveTag: z.boolean().optional(),
    tag: z.string().optional(),
    features: z.array(featureSchema).optional(),
    prices: z
      .array(
        priceSchema.superRefine((data, ctx) => {
          if (!data.startDate) {
            ctx.addIssue({
              code: "custom",
              path: ["startDate"],
              message: "Start date is required.",
            });
          }
          if (data.startDate && data.endDate) {
            if (data.startDate > data.endDate) {
              ctx.addIssue({
                code: "custom",
                path: ["endDate"],
                message: "End date must be after start date.",
              });
            }
          }
        })
      )
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.type === ProductTypeEnum.SUBSCRIPTION &&
      (!data.prices || data.prices.length === 0)
    ) {
      ctx.addIssue({
        code: "custom",
        message: `Prices are required for ${data.type} products.`,
      });
    }

    const prices = data.prices;
    if (!prices || prices.length < 2) return;

    const dateRanges = prices
      .map((price, index) => {
        if (!price.startDate) return null;
        const start = new Date(price.startDate);
        const end = price.endDate
          ? new Date(price.endDate)
          : new Date(8640000000000000); // use max date if no end

        return { index, start, end };
      })
      .filter(Boolean);

    for (let i = 0; i < dateRanges.length; i++) {
      for (let j = i + 1; j < dateRanges.length; j++) {
        const a = dateRanges[i];
        const b = dateRanges[j];

        // Check overlap
        if (a?.start <= b?.end && b?.start <= a?.end) {
          ctx.addIssue({
            code: "custom",
            path: ["prices", a.index],
            message: `Date range of price ${a.index + 1} overlaps with price ${b.index + 1}.`,
          });
          ctx.addIssue({
            code: "custom",
            path: ["prices", b.index],
            message: `Date range of price ${b.index + 1} overlaps with price ${a.index + 1}.`,
          });
        }
      }
    }
  });

export const createProductSchema = z.object({
  body: z
    .object({
      type: z.nativeEnum(ProductTypeEnum, {
        message: "Product type is required.",
      }),
      name: z.string().nonempty({ message: "Product name is required." }),
      description: z.string().nonempty({
        message: "Product description is required.",
      }),
      variant: z
        .nativeEnum(VariantTypeEnum, {
          message: "Product sub type is required.",
        })
        .optional(),
      image: z
        .object({
          fieldname: z.string(),
          originalname: z.string(),
          encoding: z.string(),
          mimetype: z.string(),
          destination: z.string(),
          filename: z.string(),
          path: z.string(),
          size: z.number(),
        })
        .optional(),
      withdrawalPeriod: z.coerce
        .number()
        .min(-1, { message: "Must be greater than -1" })
        .optional(),
      withdrawalCost: z.coerce
        .number()
        .nonnegative({ message: "Must be a non-negative number" })
        .optional(),
      cancellationPeriod: z.coerce
        .number()
        .min(-1, { message: "Must be greater than -1" })
        .optional(),
      cancellationCost: z.coerce
        .number()
        .nonnegative({ message: "Must be a non-negative number" })
        .optional(),
      trialPeriod: z.coerce
        .number()
        .min(-1, { message: "Must be greater than -1" })
        .optional(),
      vat: z.coerce
        .number()
        .nonnegative({ message: "Must be a non-negative number" })
        .max(100, { message: "Must be less than 100" }),
      isShippable: z
        .string()
        .transform((v) => v === "true")
        .optional(),
      status: z
        .string()
        .transform((v) => v === "true")
        .optional(),
      tiers: z
        .string()
        .transform((v) => JSON.parse(v))
        .pipe(z.array(tierSchema))
        .optional(),
      features: z
        .string()
        .transform((v) => JSON.parse(v))
        .pipe(z.array(featureSchema))
        .optional(),
      prices: z
        .string()
        .transform((v) => JSON.parse(v))
        .pipe(
          z.array(
            priceSchema
              .omit({ extendedPrice: true, cycles: true })
              .superRefine((data, ctx) => {
                if (!data.startDate) {
                  ctx.addIssue({
                    code: "custom",
                    path: ["startDate"],
                    message: "Start date is required.",
                  });
                }
                if (data.startDate && data.endDate) {
                  if (data.startDate > data.endDate) {
                    ctx.addIssue({
                      code: "custom",
                      path: ["endDate"],
                      message: "End date must be after start date.",
                    });
                  }
                }
              })
          )
        )
        .optional(),
    })
    .superRefine((data, ctx) => {
      if (data.type === ProductTypeEnum.ADHOC) {
        if (data.tiers) {
          ctx.addIssue({
            code: "custom",
            message: "Tiers are not allowed for Ad Hoc products.",
          });
        }
        if (data.cancellationPeriod) {
          ctx.addIssue({
            code: "custom",
            message: "Cancellation period is not allowed for Ad Hoc products.",
          });
        }
        if (data.cancellationCost) {
          ctx.addIssue({
            code: "custom",
            message: "Cancellation cost is not allowed for Ad Hoc products.",
          });
        }
        if (!data.withdrawalPeriod) {
          ctx.addIssue({
            code: "custom",
            path: ["withdrawalPeriod"],
            message: "Withdrawal period is required for Ad Hoc products.",
          });
        }
        if (Number.isNaN(data.withdrawalCost)) {
          ctx.addIssue({
            code: "custom",
            path: ["withdrawalCost"],
            message: "Withdrawal cost is required for Ad Hoc products.",
          });
        }
        const prices = data.prices;
        if (!prices || prices.length < 2) return;

        const dateRanges = prices
          .map((price, index) => {
            if (!price.startDate) return null;
            const start = new Date(price.startDate);
            const end = price.endDate
              ? new Date(price.endDate)
              : new Date(8640000000000000); // use max date if no end

            return { index, start, end };
          })
          .filter(Boolean) as { index: number; start: Date; end: Date }[];

        for (let i = 0; i < dateRanges.length; i++) {
          for (let j = i + 1; j < dateRanges.length; j++) {
            const a = dateRanges[i];
            const b = dateRanges[j];

            // Check overlap
            if (a.start <= b.end && b.start <= a.end) {
              ctx.addIssue({
                code: "custom",
                path: ["prices", a.index],
                message: `Date range of price ${a.index + 1} overlaps with price ${b.index + 1}.`,
              });
              ctx.addIssue({
                code: "custom",
                path: ["prices", b.index],
                message: `Date range of price ${b.index + 1} overlaps with price ${a.index + 1}.`,
              });
            }
          }
        }
      } else {
        if (!data.variant) {
          ctx.addIssue({
            code: "custom",
            message: "Variant is required.",
          });
        }
        if (data.prices) {
          ctx.addIssue({
            code: "custom",
            message: `Prices are not allowed for ${data.type} products.`,
          });
        }
        if (data.withdrawalPeriod) {
          ctx.addIssue({
            code: "custom",
            message: `Withdrawal period is not allowed for ${data.type} products.`,
          });
        }
        if (data.withdrawalCost) {
          ctx.addIssue({
            code: "custom",
            message: `Withdrawal cost is not allowed for ${data.type} products.`,
          });
        }
      }
    }),
});

export const updateProductSchema = z.object({
  params: z.object({
    id: z.string().transform((v) => new Types.ObjectId(v)),
  }),
  body: z
    .object({
      type: z.nativeEnum(ProductTypeEnum, {
        message: "Product type is required.",
      }),
      name: z.string().nonempty({ message: "Product name is required." }),
      description: z.string().nonempty({
        message: "Product description is required.",
      }),
      image: z
        .object({
          fieldname: z.string(),
          originalname: z.string(),
          encoding: z.string(),
          mimetype: z.string(),
          destination: z.string(),
          filename: z.string(),
          path: z.string(),
          size: z.number(),
        })
        .optional(),
      withdrawalPeriod: z.coerce
        .number()
        .min(-1, { message: "Must be greater than -1" })
        .optional(),
      withdrawalCost: z.coerce
        .number()
        .nonnegative({ message: "Must be a non-negative number" })
        .optional(),
      cancellationPeriod: z.coerce
        .number()
        .min(-1, { message: "Must be greater than -1" })
        .optional(),
      cancellationCost: z.coerce
        .number()
        .nonnegative({ message: "Must be a non-negative number" })
        .optional(),
      trialPeriod: z.coerce
        .number()
        .min(-1, { message: "Must be greater than -1" })
        .optional(),
      vat: z.coerce
        .number()
        .nonnegative({ message: "Must be a non-negative number" })
        .max(100, { message: "Must be less than 100" }),
      isShippable: z
        .string()
        .transform((v) => v === "true")
        .optional(),
      status: z
        .string()
        .transform((v) => v === "true")
        .optional(),
      tiers: z
        .string()
        .transform((v) => JSON.parse(v))
        .pipe(z.array(tierSchema))
        .optional(),
      features: z
        .string()
        .transform((v) => JSON.parse(v))
        .pipe(z.array(featureSchema))
        .optional(),
      prices: z
        .string()
        .transform((v) => JSON.parse(v))
        .pipe(
          z.array(
            priceSchema
              .omit({ extendedPrice: true, cycles: true })
              .superRefine((data, ctx) => {
                if (!data.startDate) {
                  ctx.addIssue({
                    code: "custom",
                    path: ["startDate"],
                    message: "Start date is required.",
                  });
                }
                if (data.startDate && data.endDate) {
                  if (data.startDate > data.endDate) {
                    ctx.addIssue({
                      code: "custom",
                      path: ["endDate"],
                      message: "End date must be after start date.",
                    });
                  }
                }
              })
          )
        )
        .optional(),
    })
    .partial(),
});

export const getAllProductsSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/, "Page must be a valid number").optional(),
    limit: z.string().regex(/^\d+$/, "Limit must be a valid number").optional(),
    filter: z
      .string()
      .transform((v) => (v ? JSON.parse(v) : v))
      .optional(),
  }),
});

export const getOrDeleteProductByIdSchema = z.object({
  params: z.object({
    id: z.string().transform((v) => new Types.ObjectId(v)),
  }),
  query: z.object({
    mask: z
      .string()
      .transform((v) => v === "true")
      .optional(),
  }),
});

export const getTierByIdSchema = getOrDeleteProductByIdSchema;
