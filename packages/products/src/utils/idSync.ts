import type { HydratedDocument } from "mongoose";

import { Variant } from "../models/variant";
import { Plan } from "../models/plan";
import { Price } from "../models/price";
import type { Product } from "../models/product";
import type { Variant as VariantDoc } from "../models/variant";
import type { Plan as PlanDoc } from "../models/plan";
import { buildVariantId, buildPlanId, buildPriceId } from "./id";

export async function resyncVariantIdsForProduct(
  product: HydratedDocument<Product>,
): Promise<void> {
  const variants = await Variant.find({ productId: product._id });

  for (const variant of variants) {
    const nextId = buildVariantId(product.id, variant.name);
    if (variant.id === nextId) continue;

    variant.id = nextId;
    await variant.save();
    await resyncPlanIdsForVariant(variant);
  }
}

export async function resyncPlanIdsForVariant(
  variant: HydratedDocument<VariantDoc>,
): Promise<void> {
  const plans = await Plan.find({ variantId: variant._id });

  for (const plan of plans) {
    const nextId = buildPlanId(variant.id, plan.name);
    if (plan.id === nextId) continue;

    plan.id = nextId;
    await plan.save();
    await resyncPriceIdsForPlan(plan);
  }
}

export async function resyncPriceIdsForPlan(
  plan: HydratedDocument<PlanDoc>,
): Promise<void> {
  const prices = await Price.find({ planId: plan._id });

  for (const price of prices) {
    const nextId = buildPriceId(plan.id, price.startDate, price.currency);
    if (price.id === nextId) continue;

    price.id = nextId;
    await price.save();
  }
}

