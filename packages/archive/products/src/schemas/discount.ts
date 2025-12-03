import { z } from "zod";
import { DiscountType } from "../interfaces/discount";

export const discountSchema = z.object({
  value: z.number().nonnegative({ message: "Must be a non-negative number" }),
  type: z.nativeEnum(DiscountType),
});
