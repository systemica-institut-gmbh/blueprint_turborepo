import { config as dotenvConfig } from "dotenv";

import type { EncryptionConfig } from "../types/config";

// Load environment variables
dotenvConfig();

/**
 * Get the current encryption configuration from environment variables
 */
export function getConfig(): EncryptionConfig {
  return {
    useEnvKeys: process.env.USE_ENV_KEYS === "true",
    useEnvPepper: process.env.USE_ENV_PEPPER === "true",
    opVault: process.env.OP_VAULT || "Crypto-Keys",
    opServiceAccountToken: process.env.OP_SERVICE_ACCOUNT_TOKEN,
    opConnectHost: process.env.OP_CONNECT_HOST,
    opConnectToken: process.env.OP_CONNECT_TOKEN,
    logLevel: (process.env.LOG_LEVEL as EncryptionConfig["logLevel"]) || "info",
  };
}

/**
 * Validate the configuration
 */
export function validateConfig(config: EncryptionConfig): void {
  if (!config.useEnvKeys) {
    // Validate 1Password configuration
    if (!config.opServiceAccountToken && !config.opConnectToken) {
      throw new Error(
        "Either OP_SERVICE_ACCOUNT_TOKEN or OP_CONNECT_TOKEN must be set when not using environment keys",
      );
    }
    if (!config.opVault) {
      throw new Error("OP_VAULT must be set when not using environment keys");
    }
  } else {
    // Validate environment key configuration
    const requiredEnvVars = [
      "KEK1_ENV",
      "KEK1_VERSION_ENV",
      "KEK2_ENV",
      "KEK2_VERSION_ENV",
    ];
    const missing = requiredEnvVars.filter((v) => !process.env[v]);
    if (missing.length > 0) {
      throw new Error(
        `Missing required environment variables when USE_ENV_KEYS=true: ${missing.join(", ")}`,
      );
    }
  }
}

/**
 * Get environment key configuration
 */
export interface EnvKeyConfig {
  kek1: {
    key: string;
    version: string;
  };
  kek2: {
    key: string;
    version: string;
  };
}

export function getEnvKeyConfig(): EnvKeyConfig {
  return {
    kek1: {
      key: process.env.KEK1_ENV!,
      version: process.env.KEK1_VERSION_ENV!,
    },
    kek2: {
      key: process.env.KEK2_ENV!,
      version: process.env.KEK2_VERSION_ENV!,
    },
  };
}

/**
 * Get dashboard configuration
 */
export interface DashboardConfig {
  enabled: boolean;
  port: number;
  username?: string;
  password?: string;
}

export function getDashboardConfig(): DashboardConfig {
  return {
    enabled: process.env.DASHBOARD_ENABLED !== "false",
    port: parseInt(process.env.DASHBOARD_PORT || "3000", 10),
    username: process.env.DASHBOARD_USERNAME,
    password: process.env.DASHBOARD_PASSWORD,
  };
}
