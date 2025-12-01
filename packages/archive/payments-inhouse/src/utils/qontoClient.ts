// packages/payments-inhouse/src/utils/qontoClient.ts
import type { HeadersInit } from "bun";

const urls = {
  production: "https://thirdparty.qonto.com/v2/",
  sandbox: "https://thirdparty-sandbox.staging.qonto.co/v2/",
};

/**
 * Get Qonto base URL based on environment
 */
function getQontoBaseUrl(): string {
  const nodeEnv = process.env.NODE_ENV;
  return nodeEnv === "production" ? urls.production : urls.sandbox;
}

/**
 * Get Qonto request headers
 */
function getQontoHeaders(): HeadersInit {
  const apiKey = process.env.QONTO_API_KEY;
  const stagingToken = process.env.QONTO_STAGING_TOKEN;
  const nodeEnv = process.env.NODE_ENV;

  if (!apiKey) {
    throw new Error("QONTO_API_KEY not configured");
  }

  const headers: HeadersInit = {
    Authorization: apiKey,
    "Content-Type": "application/json",
  };

  if (nodeEnv !== "production" && stagingToken) {
    headers["X-Qonto-Staging-Token"] = stagingToken;
  }

  return headers;
}

/**
 * Make GET request to Qonto API
 */
export async function qontoGet<T = Record<string, unknown>>(
  endpoint: string,
  params?: Record<string, string>
): Promise<T> {
  const baseUrl = getQontoBaseUrl();
  const url = new URL(endpoint, baseUrl);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });
  }

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: getQontoHeaders(),
  });

  if (!response.ok) {
    throw new Error(`Qonto API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data as T;
}

/**
 * Make POST request to Qonto API
 */
export async function qontoPost<T = Record<string, unknown>>(
  endpoint: string,
  body: Record<string, unknown>
): Promise<T> {
  const baseUrl = getQontoBaseUrl();
  const url = new URL(endpoint, baseUrl);

  const response = await fetch(url.toString(), {
    method: "POST",
    headers: getQontoHeaders(),
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Qonto API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data as T;
}

/**
 * Get Qonto credit IBAN from ENV
 */
export function getCreditIban(): string {
  const iban = process.env.QONTO_CREDIT_IBAN;
  if (!iban) {
    throw new Error("QONTO_CREDIT_IBAN not configured");
  }
  return iban;
}