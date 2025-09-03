import * as sodium from "libsodium-wrappers";
import { KEK, KeyManagementError } from "../types/index";
import { getConfig, getEnvKeyConfig, validateConfig } from "../utils/config";
import { logger } from "../utils/logger";
// 1Password SDKs
// - Connect Server SDK
// - Service Account (Cloud) SDK
// We keep types as 'any' to avoid imposing SDK type versions and to preserve
// compatibility without leaking SDK types through our public API.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { OnePasswordConnect } = require("@1password/connect");
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { createClient: createOPClient } = require("@1password/sdk");

/**
 * Manages Key Encryption Keys (KEKs) from either 1Password or environment variables
 */
export class KeyManager {
  private static instance: KeyManager;
  // Exactly one of these will be set depending on environment
  private opConnectClient?: any;
  private opServiceClient?: any;
  private config = getConfig();
  private initialized = false;
  private cachedKEKs: Map<string, KEK> = new Map();
  private vaultId?: string;

  private constructor() {}

  /**
   * Get singleton instance
   */
  static getInstance(): KeyManager {
    if (!KeyManager.instance) {
      KeyManager.instance = new KeyManager();
    }
    return KeyManager.instance;
  }

  /**
   * Initialize the key manager
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      // Refresh config at initialization time to pick up environment set during tests/runtime
      this.config = getConfig();
      validateConfig(this.config);
      await sodium.ready;

      if (!this.config.useEnvKeys) {
        await this.initializeOnePassword();
      }

      this.initialized = true;
      logger.info("KeyManager initialized successfully");
    } catch (error) {
      logger.error("Failed to initialize KeyManager", error);
      throw new KeyManagementError(
        "Failed to initialize key management",
        "INIT_ERROR",
      );
    }
  }

  /**
   * Initialize 1Password client
   */
  private async initializeOnePassword(): Promise<void> {
    try {
      if (this.config.opConnectHost && this.config.opConnectToken) {
        // Use 1Password Connect Server SDK
        this.opConnectClient = OnePasswordConnect({
          serverURL: this.config.opConnectHost,
          token: this.config.opConnectToken,
          keepAlive: true,
        });
      } else if (this.config.opServiceAccountToken) {
        // Use 1Password Service Account SDK
        this.opServiceClient = await createOPClient({
          auth: this.config.opServiceAccountToken,
          integrationName: "@rrfo/encryption",
          integrationVersion: "1.0.0",
        });
      } else {
        throw new Error("No 1Password authentication configured");
      }

      // Get vault ID by name
      let vault: any | undefined;
      if (this.opConnectClient) {
        const vaults = await this.opConnectClient.getVaults();
        vault = vaults.find((v: any) => v.name === this.config.opVault);
      } else if (this.opServiceClient) {
        const vaults = await this.opServiceClient.vaults.list();
        vault = vaults.find((v: any) => v.name === this.config.opVault);
      }

      if (!vault) {
        throw new Error(`Vault not found: ${this.config.opVault}`);
      }

      this.vaultId = vault.id;
      logger.info("1Password client initialized (SDK)", { vault: vault.name });
    } catch (error) {
      logger.error("Failed to initialize 1Password client (SDK)", error);
      throw new KeyManagementError(
        "Failed to connect to 1Password",
        "OP_CONNECTION_ERROR",
      );
    }
  }

  /**
   * Get a KEK by ID and version
   */
  async getKEK(kekId: string, version?: string): Promise<KEK> {
    await this.ensureInitialized();

    const cacheKey = `${kekId}_${version || "latest"}`;

    // Check cache first
    if (this.cachedKEKs.has(cacheKey)) {
      logger.debug("Returning cached KEK", { kekId, version });
      return this.cachedKEKs.get(cacheKey)!;
    }

    const kek = this.config.useEnvKeys
      ? await this.getKEKFromEnv(kekId, version)
      : await this.getKEKFromOnePassword(kekId, version);

    // Cache the KEK
    this.cachedKEKs.set(cacheKey, kek);
    return kek;
  }

  /**
   * Get KEK from environment variables
   */
  private async getKEKFromEnv(kekId: string, version?: string): Promise<KEK> {
    let keyData: { key: string; version: string };

    // If a specific version is requested, try to find it first
    if (version) {
      const versionedEnvKey = `${kekId}_${version.toUpperCase()}_ENV`;
      const versionedEnvVersion = `${kekId}_${version.toUpperCase()}_VERSION_ENV`;

      if (process.env[versionedEnvKey] && process.env[versionedEnvVersion]) {
        keyData = {
          key: process.env[versionedEnvKey]!,
          version: process.env[versionedEnvVersion]!,
        };
      } else {
        // Fall back to default environment variables
        const envConfig = getEnvKeyConfig();
        if (kekId === "KEK1") {
          keyData = envConfig.kek1;
        } else if (kekId === "KEK2") {
          keyData = envConfig.kek2;
        } else {
          throw new KeyManagementError(
            `Unknown KEK ID: ${kekId}`,
            "UNKNOWN_KEK_ID",
          );
        }

        // Verify version matches
        if (version !== keyData.version) {
          throw new KeyManagementError(
            `KEK version mismatch. Expected: ${version}, Got: ${keyData.version}. Try setting ${versionedEnvKey} and ${versionedEnvVersion}`,
            "VERSION_MISMATCH",
          );
        }
      }
    } else {
      // No specific version requested, use default
      const envConfig = getEnvKeyConfig();
      console.log("envConfig", envConfig);
      if (kekId === "KEK1") {
        keyData = envConfig.kek1;
      } else if (kekId === "KEK2") {
        keyData = envConfig.kek2;
      } else {
        throw new KeyManagementError(
          `Unknown KEK ID: ${kekId}`,
          "UNKNOWN_KEK_ID",
        );
      }
    }

    try {
      // Sanitize and decode key material from env
      let raw = String(keyData.key || "").trim();
      // Remove surrounding quotes if present
      if (
        (raw.startsWith('"') && raw.endsWith('"')) ||
        (raw.startsWith("'") && raw.endsWith("'"))
      ) {
        raw = raw.slice(1, -1);
      }
      // Remove whitespace and newlines
      raw = raw.replace(/\s+/g, "");
      // Allow optional prefixes like base64:
      if (/^base64:/i.test(raw)) {
        raw = raw.replace(/^base64:/i, "");
      }

      let keyBytes: Uint8Array | null = null;

      // Try standard base64 first
      try {
        keyBytes = sodium.from_base64(raw, sodium.base64_variants.ORIGINAL);
        console.log("keyBytes original", keyBytes);
        console.log("keyBytes original length", keyBytes.length);
      } catch {
        // Fallbacks: URLSAFE variants
        try {
          keyBytes = sodium.from_base64(
            raw,
            sodium.base64_variants.URLSAFE_NO_PADDING,
          );
          console.log("keyBytes URLSAFE_NO_PADDING", keyBytes);
        } catch {
          try {
            keyBytes = sodium.from_base64(raw, sodium.base64_variants.URLSAFE);
            console.log("keyBytes URLSAFE", keyBytes);
          } catch {
            keyBytes = null;
          }
        }
      }

      // If base64 decoding did not succeed, try hex (e.g., 64 hex chars)
      if (!keyBytes && /^[0-9a-fA-F]+$/.test(raw)) {
        try {
          keyBytes = sodium.from_hex(raw);
          console.log("keyBytes hex", keyBytes);
        } catch {
          keyBytes = null;
        }
      }

      if (!keyBytes) {
        throw new Error("Unable to decode KEK (not valid base64/hex)");
      }

      // Validate key length for XChaCha20
      const expectedLen = 32;
      if (keyBytes.length !== expectedLen) {
        console.log("keyBytes length", keyBytes.length);
        console.log("expectedLen", expectedLen);
        throw new Error(`Invalid key length for XChaCha20-Poly1305`);
      }

      return {
        key: keyBytes,
        version: keyData.version,
        id: kekId,
      };
    } catch (error) {
      logger.error("Failed to decode KEK from environment", error);
      throw new KeyManagementError(
        `Failed to load ${kekId} from environment`,
        "ENV_KEY_ERROR",
      );
    }
  }

  /**
   * Get KEK from 1Password
   */
  private async getKEKFromOnePassword(
    kekId: string,
    version?: string,
  ): Promise<KEK> {
    if ((!this.opConnectClient && !this.opServiceClient) || !this.vaultId) {
      throw new KeyManagementError(
        "1Password client not initialized",
        "OP_NOT_INITIALIZED",
      );
    }

    try {
      const itemTitle = version ? `${kekId}_${version}` : undefined;

      logger.debug("Fetching KEK from 1Password (SDK)", {
        vault: this.config.opVault,
        itemTitle: itemTitle || `${kekId}_v* (latest)`,
      });

      // Discover target item
      let targetItem: any | undefined;
      if (this.opConnectClient) {
        const items = await this.opConnectClient.getItems(this.vaultId);
        if (itemTitle) {
          targetItem = items.find((i: any) => i.title === itemTitle);
        } else {
          const kekItems = items.filter((i: any) =>
            i.title.startsWith(`${kekId}_v`),
          );
          kekItems.sort(
            (a: any, b: any) =>
              parseInt(b.title.split("_v")[1] || "0", 10) -
              parseInt(a.title.split("_v")[1] || "0", 10),
          );
          targetItem = kekItems[0];
        }
        if (!targetItem) {
          throw new KeyManagementError(`KEK not found`, "KEK_NOT_FOUND");
        }
        // Fetch full item
        targetItem = await this.opConnectClient.getItem(
          this.vaultId,
          targetItem.id,
        );
      } else {
        const items = await this.opServiceClient.items.list(this.vaultId);
        if (itemTitle) {
          targetItem = items.find((i: any) => i.title === itemTitle);
        } else {
          const kekItems = items.filter((i: any) =>
            i.title.startsWith(`${kekId}_v`),
          );
          kekItems.sort(
            (a: any, b: any) =>
              parseInt(b.title.split("_v")[1] || "0", 10) -
              parseInt(a.title.split("_v")[1] || "0", 10),
          );
          targetItem = kekItems[0];
        }
        if (!targetItem) {
          throw new KeyManagementError(`KEK not found`, "KEK_NOT_FOUND");
        }
        targetItem = await this.opServiceClient.items.get(
          this.vaultId,
          targetItem.id,
        );
      }

      // Extract key material from fields
      let keyMaterial: string | undefined;
      const fields: any[] = Array.isArray(targetItem.fields)
        ? targetItem.fields
        : [];
      const keyField = fields.find(
        (f: any) =>
          (typeof f.label === "string" &&
            ["key", "password"].includes(f.label.toLowerCase())) ||
          (typeof f.type === "string" && f.type.toUpperCase() === "CONCEALED"),
      );
      if (keyField && keyField.value) {
        keyMaterial = String(keyField.value);
      }

      if (!keyMaterial) {
        throw new KeyManagementError(
          "Key material not found in 1Password item",
          "KEY_MATERIAL_NOT_FOUND",
        );
      }

      // Decode the key
      const keyBytes = sodium.from_base64(
        keyMaterial,
        sodium.base64_variants.ORIGINAL,
      );

      // Validate key length
      if (
        keyBytes.length !== sodium.crypto_aead_xchacha20poly1305_ietf_KEYBYTES
      ) {
        throw new Error("Invalid key length for XChaCha20-Poly1305");
      }

      // Extract version from title
      const extractedVersion = String(targetItem.title).split("_")[1] || "v1";

      return {
        key: keyBytes,
        version: extractedVersion,
        id: kekId,
      };
    } catch (error) {
      if (error instanceof KeyManagementError) throw error;
      logger.error("Failed to fetch KEK from 1Password (SDK)", error);
      throw new KeyManagementError(
        `Failed to fetch ${kekId} from 1Password`,
        "OP_FETCH_ERROR",
      );
    }
  }

  /**
   * Get current KEK versions
   */
  async getCurrentKEKVersions(): Promise<{ kek1: string; kek2: string }> {
    await this.ensureInitialized();

    if (this.config.useEnvKeys) {
      const envConfig = getEnvKeyConfig();
      return {
        kek1: envConfig.kek1.version,
        kek2: envConfig.kek2.version,
      };
    }

    // Get latest versions from 1Password
    const kek1 = await this.getKEK("KEK1");
    const kek2 = await this.getKEK("KEK2");

    return {
      kek1: kek1.version,
      kek2: kek2.version,
    };
  }

  /**
   * Test connectivity to key source
   */
  async testConnectivity(): Promise<{ connected: boolean; error?: string }> {
    try {
      await this.ensureInitialized();

      if (this.config.useEnvKeys) {
        // For env keys, just check if they're present
        const envConfig = getEnvKeyConfig();
        return { connected: !!(envConfig.kek1.key && envConfig.kek2.key) };
      }

      // Test 1Password connectivity via SDK
      if (this.opConnectClient) {
        await this.opConnectClient.getVaults();
        return { connected: true };
      }
      if (this.opServiceClient) {
        await this.opServiceClient.vaults.list();
        return { connected: true };
      }
      return { connected: false, error: "1Password client not initialized" };
    } catch (error) {
      return {
        connected: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Clear cached KEKs
   */
  clearCache(): void {
    this.cachedKEKs.clear();
    logger.debug("KEK cache cleared");
  }

  /**
   * Ensure the manager is initialized
   */
  private async ensureInitialized(): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }
  }
}
