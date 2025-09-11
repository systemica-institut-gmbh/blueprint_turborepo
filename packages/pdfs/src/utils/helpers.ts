export const formatDate = (dateStr: string): string => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return ""; // Return empty string instead of original

  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0"); // months are 0-indexed
  const year = d.getFullYear();
  return `${day}.${month}.${year}`;
};

export const addDays = (dateStr: string, days: number): string => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return ""; // Return empty string instead of original

  d.setDate(d.getDate() + days);

  return d.toISOString().split("T")[0] || ""; // Add fallback for undefined
};

export const calculateDueDate = (
  creationDate: string,
  dueDays: number
): string => {
  const dueDate = addDays(creationDate, dueDays);
  return formatDate(dueDate);
};

export const calculateInvoiceTotal = (
  invoiceLineItems: Array<{ lineTotal: string }>
): string => {
  if (!invoiceLineItems || !Array.isArray(invoiceLineItems)) {
    return "0.00";
  }

  const total = invoiceLineItems.reduce((sum, item) => {
    const lineTotal = parseFloat(item.lineTotal) || 0;
    return sum + lineTotal;
  }, 0);

  return total.toFixed(2);
};

/**
 * Template name mapping/override configuration
 * Maps contentFileName to actual template file names
 */
const templateNameMapping: Record<string, string> = {
  creditNote: "invoice", // creditNote uses invoice.html template
};

/**
 * Gets the actual template file name to use, considering any overrides
 * @param contentFileName - The requested content file name
 * @returns The actual template file name to use
 */
export const getTemplateName = (contentFileName: string): string => {
  return templateNameMapping[contentFileName] || contentFileName;
};
