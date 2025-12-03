// Remove calculateProRataRefund if it exists
// Keep other helper functions


export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function daysSincePurchase(purchaseDate: Date): number {
  const now = new Date();
  const diff = now.getTime() - purchaseDate.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

export function calculateDueDate(
  issueDate: Date,
  dueDays: number = 14
): Date {
  return addDays(issueDate, dueDays);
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