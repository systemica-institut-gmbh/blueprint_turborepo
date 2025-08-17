/**
 * Discount type enum
 * @description Discount type enum
 * @property {string} PERCENTAGE - Percentage discount
 * @property {string} FIXED - Fixed discount
 */
export enum DiscountTypeEnum {
  PERCENTAGE = "Percentage",
  FIXED = "Fixed",
}

/**
 * Discount interface
 * @interface
 * @property {number} value - Discount value
 * @property {DiscountTypeEnum} type - Discount type
 */
export interface IDiscount {
  value: number;
  type: DiscountTypeEnum;
}
