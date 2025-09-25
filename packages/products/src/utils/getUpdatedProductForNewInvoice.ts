import { IProductItem } from "../../interfaces/product/productInterface";
import { DiscountTypeEnum } from "../../interfaces/discount/discountInterface";
import { calculateLineTotal } from "../calculation/calculateLine";

export const getUpdatedProductsForNewInvoice = (
  originalProducts: IProductItem[],
  cancelledProducts: IProductItem[],
): IProductItem[] => {
  const newProducts: IProductItem[] = [];

  console.log({ originalProducts, cancelledProducts });

  for (const originalProduct of originalProducts) {
    const cancelledProduct = cancelledProducts.find((p) =>
      originalProduct.id.equals
        ? originalProduct.id.equals(p.id)
        : originalProduct.id === p.id,
    );

    // If no cancellation found, keep the original product
    if (!cancelledProduct) {
      newProducts.push({ ...originalProduct });
      continue;
    }

    // Calculate total net amount (original + cancellation)
    const totalNet =
      calculateLineTotal(originalProduct) +
      calculateLineTotal({
        ...cancelledProduct,
        preserveNegative: true,
      });

    // If total is effectively zero, skip this product
    if (Math.abs(totalNet) < 0.01) {
      continue;
    }

    // Determine quantity for new invoice
    let newQuantity: number;
    if (Math.abs(cancelledProduct.price) < originalProduct.price) {
      // Partial refund - keep original quantity
      newQuantity = originalProduct.quantity || 1;
    } else {
      // Full refund - subtract cancelled quantity
      newQuantity =
        (originalProduct.quantity || 1) -
        Math.abs(cancelledProduct.quantity || 1);
    }

    // Skip if quantity is zero or negative
    if (newQuantity <= 0) {
      continue;
    }

    // Calculate new unit price
    const vatFactor = 1 + (originalProduct.vat || 0) / 100;
    const discountValue = originalProduct.discount?.value || 0;
    const totalPerUnitAfterVat = totalNet / newQuantity;
    const priceMinusDiscount = totalPerUnitAfterVat / vatFactor;

    let newPrice: number;
    if (originalProduct.discount?.type === DiscountTypeEnum.PERCENTAGE) {
      newPrice = priceMinusDiscount / (1 - discountValue / 100);
    } else {
      newPrice = priceMinusDiscount + discountValue;
    }

    newPrice = Number(newPrice.toFixed(2));

    newProducts.push({
      id: originalProduct?.id,
      tier: originalProduct?.tier,
      name: originalProduct?.name,
      type: originalProduct?.type,
      vat: originalProduct?.vat,
      discount: originalProduct?.discount,
      quantity: newQuantity,
      price: newPrice,
    });
  }

  return newProducts;
};
