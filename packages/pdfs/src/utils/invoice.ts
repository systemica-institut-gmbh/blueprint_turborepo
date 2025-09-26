export const calculateInvoiceTotal = (
  invoiceLineItems: Array<{ totalIncludingVat: string }>,
): string => {
  if (!invoiceLineItems || !Array.isArray(invoiceLineItems)) {
    return "0.00";
  }

  const total = invoiceLineItems.reduce((sum, item) => {
    const lineTotal = parseFloat(item.totalIncludingVat) || 0;
    return sum + lineTotal;
  }, 0);

  return total.toFixed(2);
};
