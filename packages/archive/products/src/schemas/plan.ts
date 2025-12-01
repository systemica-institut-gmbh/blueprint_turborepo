import { z } from "zod";
import { pagination } from "@repo/validation/zod/pagination";
import { nonEmptyString } from "@repo/validation/zod/string";
import {
  ExitPolicyKind,
  ExitRefund,
  ExitEffective,
  ExitWindowMode,
  ExitAnchor,
} from "../interfaces/exitPolicy";
import { BillingType } from "../models/plan";

const exitWindowSchema = z.object({
  mode: z.nativeEnum(ExitWindowMode),
  days: z.number().int().positive().optional(),
  anchor: z.nativeEnum(ExitAnchor).optional(),
});

const exitPolicySchema = z.object({
  kind: z.nativeEnum(ExitPolicyKind),
  window: exitWindowSchema,
  effective: z.nativeEnum(ExitEffective),
  refund: z.nativeEnum(ExitRefund),
  fee: z.number().min(0).default(0),
  constraints: z
    .object({
      consumerOnly: z.boolean().optional(),
      firstCycleOnly: z.boolean().optional(),
    })
    .optional(),
});

export const planIdSchema = z.object({
  planId: nonEmptyString,
});

export const createPlanSchema = z.object({
  id: nonEmptyString.optional(),
  name: nonEmptyString.max(100),
  variantId: nonEmptyString,
  billingType: z.nativeEnum(BillingType),
  cycleLength: z.number().int().positive().optional(),
  trialDays: z.number().int().min(0).default(0),
  cycleThreshold: z.number().int().min(0).default(0),
  exitPolicies: z.array(exitPolicySchema).optional(),
});

export const updatePlanSchema = createPlanSchema.omit({ id: true }).partial();

const plansPagination = pagination({ allowedSort: ["createdAt", "name"] });
const {
  limit: planLimit,
  offset: planOffset,
  sort: planSort,
} = plansPagination.shape;

export const getPlansQuerySchema = z.object({
  limit: planLimit,
  offset: planOffset,
  sort: planSort,
  variantId: nonEmptyString.optional(),
  billingType: z.nativeEnum(BillingType).optional(),
});

export type PlanIdParams = z.infer<typeof planIdSchema>;
export type CreatePlanPayload = z.infer<typeof createPlanSchema>;
export type UpdatePlanPayload = z.infer<typeof updatePlanSchema>;
export type GetPlansQueryPayload = z.infer<typeof getPlansQuerySchema>;
