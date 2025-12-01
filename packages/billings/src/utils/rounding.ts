import Decimal from "decimal.js";

// Configure Decimal.js for EN16931 compliance
Decimal.set({ rounding: Decimal.ROUND_HALF_UP });

export function round(value: number, decimals: number = 2): number {
  return new Decimal(value).toDecimalPlaces(decimals).toNumber();
}

export function calculateLineItem(
  unitPrice: number,
  quantity: number,
  discountPercentage: number,
  vatRate: number
) {
  const subtotal = round(unitPrice * quantity);
  const discountAmount = round(subtotal * (discountPercentage / 100));
  const afterDiscount = round(subtotal - discountAmount);
  const vatAmount = round(afterDiscount * (vatRate / 100));
  const total = round(afterDiscount + vatAmount);

  return {
    subtotal,
    discountAmount,
    afterDiscount,
    vatAmount,
    total,
  };
}

// ADD: Calculate invoice totals from line items
export function calculateInvoiceTotals(lineItems: Array<{
  afterDiscount: number;
  vatAmount: number;
  total: number;
}>) {
  let taxBasisTotal = 0;
  let taxTotal = 0;
  let grandTotal = 0;

  for (const item of lineItems) {
    taxBasisTotal = round(taxBasisTotal + item.afterDiscount);
    taxTotal = round(taxTotal + item.vatAmount);
    grandTotal = round(grandTotal + item.total);
  }

  return {
    taxBasisTotal,
    taxTotal,
    grandTotal,
  };
}