import { type AuthConfig } from "@repo/shared/interfaces/auth/authConfigInterface";
import { createToken, verifyToken } from "../../utils/security/jwtUtils";

export const databaseConfig: Record<string, AuthConfig> = {
  default: {
    algorithm: "EdDSA",
    createToken: createToken,
    verifyToken: verifyToken,
    accessTokenExpiresIn: 15 * 60, // 15 minutes
    refreshTokenExpiresIn: 15 * 60, // 15 minutes
  },
  incidentManagement: {
    algorithm: "EdDSA",
    createToken: createToken,
    verifyToken: verifyToken,
    accessTokenExpiresIn: 15 * 60, // 15 minutes
    refreshTokenExpiresIn: 15 * 60, // 15 minutes
  },
};

let currentCookieConfig: AuthConfig | undefined = databaseConfig.default;

export function setConfig(configKey: keyof typeof databaseConfig): void {
  const config = databaseConfig[configKey];
  if (!config) {
    throw new Error(`Cookie config "${configKey}" not found.`);
  }
  currentCookieConfig = config;
}

export function getConfig(): AuthConfig {
  if (!currentCookieConfig) {
    throw new Error("Auth config not initialized. Call setConfig first.");
  }
  return currentCookieConfig;
}

export function addConfig(configKey: string, config: AuthConfig): void {
  databaseConfig[configKey] = config;
}

export function updateConfig(configKey: string, config: AuthConfig): void {
  if (!databaseConfig[configKey]) {
    throw new Error(`Cannot update non-existent cookie config "${configKey}"`);
  }
  databaseConfig[configKey] = config;
}
