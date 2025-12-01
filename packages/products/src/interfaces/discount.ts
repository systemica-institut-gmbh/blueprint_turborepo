// No changes needed - keep as is
export enum DiscountType {
  PERCENTAGE = "percentage",
  FIXED = "fixed",
}

export interface IDiscount {
  type: DiscountType;
  value: number;
}
