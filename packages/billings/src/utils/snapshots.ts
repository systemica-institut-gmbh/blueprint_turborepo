import type { Invoice } from "../models/invoice";
import { Invoice as InvoiceModel } from "../models/invoice";
import { generateCustomerId } from "./invoiceNumberGenerator";

/**
 * Gets or creates a customer ID for a user or client
 */
export async function getOrCreateCustomerId(
  entityType: "user" | "client",
  entityId: string
): Promise<string> {
  const filter =
    entityType === "user" ? { userId: entityId } : { clientId: entityId };

  const existingInvoice = await InvoiceModel.findOne(filter)
    .sort({ createdAt: 1 })
    .select("customerId");

  if (existingInvoice) {
    return existingInvoice.customerId;
  }

  return await generateCustomerId(entityType);
}

/**
 * Snapshots buyer information from User or Client
 */
export async function snapshotBuyer(
  entityType: "user" | "client",
  entityId: string,
  customerId: string
): Promise<Invoice["buyer"]> {
  if (entityType === "user") {
    const { User } = await import("@repo/users/models/user");
    const { UserDetails } = await import("@repo/users/models/userDetails");

    const user = await User.findById(entityId);
    const userDetails = await UserDetails.findOne({ user: entityId });

    if (!user) throw new Error("User not found");

    return {
      name: `${user.firstName} ${user.lastName}`,
      email: user.email,
      vatId: undefined,
      companyName: undefined,
      address: {
        street: userDetails?.address?.streetAndHouseNumber || "",
        city: userDetails?.address?.location || "",
        postalCode: userDetails?.address?.postcode || "",
        countryCode: userDetails?.address?.country || "DE",
      },
    };
  } else {
    const { Client } = await import("@repo/clients/models/client");
    const { ClientDetail } = await import("@repo/clients/models/clientDetail");

    const client = await Client.findById(entityId);
    const clientDetail = await ClientDetail.findOne({
      _id: client?.details,
    });

    if (!client) throw new Error("Client not found");

    return {
      name: `${client.firstName} ${client.lastName}`,
      email: client.email,
      vatId: undefined,
      companyName: undefined,
      address: {
        street: "", // Client model doesn't have address in provided code
        city: "",
        postalCode: "",
        countryCode: "DE",
      },
    };
  }
}

/**
 * Snapshots seller information from environment variables
 */
export function snapshotSeller(): Invoice["seller"] {
  return {
    name: process.env.COMPANY_NAME || "",
    vatId: process.env.COMPANY_VAT_ID || "",
    taxNumber: process.env.COMPANY_TAX_NUMBER || "",
    address: {
      street: process.env.COMPANY_STREET || "",
      city: process.env.COMPANY_CITY || "",
      postalCode: process.env.COMPANY_POSTAL_CODE || "",
      countryCode: process.env.COMPANY_COUNTRY_CODE || "DE",
    },
  };
}