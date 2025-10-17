// Remove calculateProRataRefund if it exists
// Keep other helper functions

export function calculateDueDate(
  issueDate: Date,
  dueDays: number = 14
): Date {
  const dueDate = new Date(issueDate);
  dueDate.setDate(dueDate.getDate() + dueDays);
  return dueDate;
}

export function buildDescription(product: any, variant: any): string {
  return `${product.name} - ${variant.name}`;
}

export function buildVatBreakdown(lineItems: any[]): any[] {
  const breakdown = new Map<number, { taxable: number; tax: number }>();

  for (const item of lineItems) {
    const existing = breakdown.get(item.vatRate) || { taxable: 0, tax: 0 };
    breakdown.set(item.vatRate, {
      taxable: existing.taxable + item.netAmount,
      tax: existing.tax + item.vatAmount,
    });
  }

  return Array.from(breakdown.entries()).map(([rate, amounts]) => ({
    categoryCode: "S", // Standard rate
    rate,
    taxableAmount: amounts.taxable,
    taxAmount: amounts.tax,
  }));
}