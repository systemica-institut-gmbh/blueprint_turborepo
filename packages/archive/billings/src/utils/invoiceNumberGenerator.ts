import { Invoice } from "../models/invoice";

/**
 * Generates a unique invoice number in the format: RE-BLUEPRINT-YYMMDD-SEQ
 */
export async function generateInvoiceNumber(
  type: "invoice" | "credit_note" | "cancellation_invoice"
): Promise<string> {
  const now = new Date();
  const dateStr = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const todayPattern = `RE-BLUEPRINT-${dateStr}-`;

  // Find highest sequence for today
  const existing = await Invoice.find({
    "header.number": { $regex: `^${todayPattern}` },
  })
    .sort({ "header.number": -1 })
    .limit(1);

  let sequence = 1;
  if (existing.length > 0) {
    const lastNumber = existing[0]!.header!.number;
    const lastSeq = parseInt(lastNumber.split("-").pop() || "0", 10);
    sequence = lastSeq + 1;
  }

  return `${todayPattern}${String(sequence).padStart(5, "0")}`;
}

/**
 * Generates a unique customer ID for users or clients
 * Format: USR-YYMMDD-SEQ or CLT-YYMMDD-SEQ
 */
export async function generateCustomerId(
  entityType: "user" | "client" = "user"
): Promise<string> {
  const prefix = entityType === "user" ? "USR" : "CLT";
  const now = new Date();
  const dateStr = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const todayPattern = `${prefix}-${dateStr}-`;

  // Find highest sequence for today
  const existing = await Invoice.find({
    customerId: { $regex: `^${todayPattern}` },
  })
    .sort({ customerId: -1 })
    .limit(1);

  let sequence = 1;
  if (existing.length > 0) {
    const lastId = existing[0]!.customerId;
    const lastSeq = parseInt(lastId.split("-").pop() || "0", 10);
    sequence = lastSeq + 1;
  }

  return `${todayPattern}${String(sequence).padStart(5, "0")}`;
}

/**
 * Gets or creates a customer ID for a user or client
 */
export async function getOrCreateCustomerId(
  entityType: "user" | "client",
  entityId: string
): Promise<string> {
  const filter =
    entityType === "user" ? { userId: entityId } : { clientId: entityId };

  const existingInvoice = await Invoice.findOne(filter)
    .sort({ createdAt: 1 })
    .select("customerId");

  if (existingInvoice) {
    return existingInvoice.customerId;
  }

  return await generateCustomerId(entityType);
}