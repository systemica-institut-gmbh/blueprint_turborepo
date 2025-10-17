import { z } from "zod";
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
  // productType removed
  window: exitWindowSchema,
  effective: z.nativeEnum(ExitEffective),
  refund: z.nativeEnum(ExitRefund), // Only "none" and "full"
  fee: z.number().min(0).default(0),
  constraints: z
    .object({
      consumerOnly: z.boolean().optional(),
      firstCycleOnly: z.boolean().optional(),
    })
    .optional(),
});

export const createPlanSchema = z.object({
  name: z.string().min(1).max(100),
  variantId: z.string().min(1),
  billingType: z.nativeEnum(BillingType),
  cycleLength: z.number().int().positive().optional(),
  trialDays: z.number().int().default(0),
  cycleThreshold: z.number().int().min(0).default(0),
  exitPolicies: z.array(exitPolicySchema).optional(),
});

export const updatePlanSchema = createPlanSchema.partial();

export type CreatePlanPayload = z.infer<typeof createPlanSchema>;
export type UpdatePlanPayload = z.infer<typeof updatePlanSchema>;