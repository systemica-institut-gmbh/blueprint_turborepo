// packages/payments-mollie/src/utils/mollieClient.ts
import { createMollieClient } from "@mollie/api-client";
import type { MollieClient } from "@mollie/api-client";

let mollieClientInstance: MollieClient | null = null;

/**
 * Get or create Mollie client instance
 */
export function getMollieClient(): MollieClient {
  if (!mollieClientInstance) {
    const apiKey = process.env.MOLLIE_API_KEY;

    if (!apiKey) {
      throw new Error("MOLLIE_API_KEY not configured");
    }

    mollieClientInstance = createMollieClient({
      apiKey,
    });
  }

  return mollieClientInstance;
}

/**
 * Get Mollie webhook URL
 */
export function getWebhookUrl(): string {
  return `${process.env.API_URL}/payments/mollie/webhook`;
}

/**
 * Get Mollie payment redirect URL
 */
export function getRedirectUrl(invoiceId: string): string {
  return `${process.env.APP_URL}/invoices/${invoiceId}?payment=success`;
}

/**
 * Get Mollie payment return URL
 */
export function getReturnUrl(invoiceId: string): string {
  return `${process.env.APP_URL}/invoices/${invoiceId}`;
}