import sodium from "libsodium-wrappers";
import type { EncryptionConfig } from "../types";
import { KeyManagementError } from "../types";
import { getConfig } from "../utils/config";
import { logger } from "../utils/logger";
// 1Password SDKs (loaded via require to avoid exporting SDK types)
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { OnePasswordConnect } = require("@1password/connect");
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { createClient: createOPClient } = require("@1password/sdk");

export interface Pepper {
  value: Uint8Array;
  version: string;
}

/**
 * Manages loading a versioned pepper for Argon2id hashing from either env or 1Password
 */
export class PepperManager {
  private static instance: PepperManager | undefined;
  private config: EncryptionConfig;
  private opConnectClient?: any;
  private opServiceClient?: any;
  private vaultId?: string;
  private initialized = false;
  private cache: Map<string, Pepper> = new Map();

  private constructor() {
    this.config = getConfig();
  }

  static getInstance(): PepperManager {
    if (!this.instance) this.instance = new PepperManager();
    return this.instance;
  }

  /**
   * Test-only utility to reset the singleton so that env changes take effect
   */
  static resetForTests(): void {
    if (this.instance) {
      this.instance.cache.clear();
    }
    this.instance = undefined;
  }

  private async ensureInitialized(): Promise<void> {
    if (this.initialized) return;
    await sodium.ready;
    if (!this.config.useEnvPepper) {
      await this.initializeOnePassword();
    }
    this.initialized = true;
  }

  private async initializeOnePassword(): Promise<void> {
    try {
      if (this.config.opConnectHost && this.config.opConnectToken) {
        this.opConnectClient = OnePasswordConnect({
          serverURL: this.config.opConnectHost,
          token: this.config.opConnectToken,
          keepAlive: true,
        });
      } else if (this.config.opServiceAccountToken) {
        this.opServiceClient = await createOPClient({
          auth: this.config.opServiceAccountToken,
          integrationName: "@rrfo/encryption",
          integrationVersion: "1.0.0",
        });
      } else {
        throw new Error("No 1Password auth configured for PepperManager");
      }

      // Resolve vault by name
      let vault: any | undefined;
      if (this.opConnectClient) {
        const vaults = await this.opConnectClient.getVaults();
        vault = vaults.find((v: any) => v.name === this.config.opVault);
      } else if (this.opServiceClient) {
        const vaults = await this.opServiceClient.vaults.list();
        vault = vaults.find((v: any) => v.name === this.config.opVault);
      }
      if (!vault) throw new Error(`Vault not found: ${this.config.opVault}`);
      this.vaultId = vault.id;
    } catch (err) {
      logger.error("PepperManager: failed to initialize 1Password (SDK)", err);
      throw new KeyManagementError(
        "PEPPER_OP_CONNECTION_ERROR",
        "PEPPER_OP_CONNECTION_ERROR",
      );
    }
  }

  async getPepper(version?: string): Promise<Pepper> {
    await this.ensureInitialized();
    const cacheKey = version || "latest";
    if (this.cache.has(cacheKey)) return this.cache.get(cacheKey)!;

    const pepper = this.config.useEnvPepper
      ? await this.getPepperFromEnv(version)
      : await this.getPepperFromOnePassword(version);

    this.cache.set(cacheKey, pepper);
    return pepper;
  }

  private async getPepperFromEnv(version?: string): Promise<Pepper> {
    const envVersion = process.env.PEPPER_VERSION_ENV!;
    const envPepper = process.env.PEPPER_ENV!;
    if (!envPepper || !envVersion) {
      throw new KeyManagementError(
        "Missing PEPPER_ENV/PEPPER_VERSION_ENV",
        "PEPPER_ENV_MISSING",
      );
    }
    if (version && version !== envVersion) {
      // Test-friendly multi-version support via PEPPER_ENV_vX variables
      const altEnvKey = `PEPPER_ENV_${version}`;
      const altPepper = process.env[altEnvKey];
      if (!altPepper) {
        throw new KeyManagementError(
          `Pepper version mismatch. Expected: ${version}, Got: ${envVersion}`,
          "PEPPER_VERSION_MISMATCH",
        );
      }
      const value = sodium.from_base64(
        altPepper,
        sodium.base64_variants.ORIGINAL,
      );
      return { value, version };
    }
    const value = sodium.from_base64(
      envPepper,
      sodium.base64_variants.ORIGINAL,
    );
    return { value, version: envVersion };
  }

  private async getPepperFromOnePassword(version?: string): Promise<Pepper> {
    try {
      // Items are expected to be named PEPPER_vX
      if (version) {
        const itemTitle = `PEPPER_${version}`;
        const item = await this.fetchItemByTitle(itemTitle);
        return this.itemToPepper(item);
      } else {
        // Find latest by sorting vN
        let items: any[] = [];
        if (this.opConnectClient) {
          items = await this.opConnectClient.getItems(this.vaultId);
        } else if (this.opServiceClient) {
          items = await this.opServiceClient.items.list(this.vaultId);
        }
        const peppers = items.filter((i: any) =>
          /^PEPPER_v\d+$/i.test(i.title),
        );
        if (peppers.length === 0)
          throw new Error("No PEPPER items found in vault");
        peppers.sort(
          (a: any, b: any) =>
            parseInt(b.title.split("_v")[1]) - parseInt(a.title.split("_v")[1]),
        );
        const latest = await this.getItem(peppers[0].id);
        return this.itemToPepper(latest);
      }
    } catch (err) {
      logger.error("PepperManager: failed to load pepper from 1Password", err);
      throw new KeyManagementError("PEPPER_LOAD_ERROR", "PEPPER_LOAD_ERROR");
    }
  }

  private async fetchItemByTitle(title: string): Promise<any> {
    let items: any[] = [];
    if (this.opConnectClient) {
      items = await this.opConnectClient.getItems(this.vaultId);
    } else if (this.opServiceClient) {
      items = await this.opServiceClient.items.list(this.vaultId);
    }
    const found = items.find((i: any) => i.title === title);
    if (!found) throw new Error(`Pepper item not found: ${title}`);
    return this.getItem(found.id);
  }

  private async getItem(id: string): Promise<any> {
    if (this.opConnectClient) {
      return this.opConnectClient.getItem(this.vaultId, id);
    }
    return this.opServiceClient!.items.get(this.vaultId, id);
  }

  private itemToPepper(item: any): Pepper {
    const title: string = item.title; // e.g., PEPPER_v1
    const version = title.split("_v")[1];
    // 1Password item password field is where we store the base64 pepper
    const secretField =
      item.fields?.find(
        (f: any) =>
          (f.type === "CONCEALED" || f.type === "STRING") &&
          f.label?.toLowerCase() === "password",
      ) || item.fields?.find((f: any) => f.value);
    if (!secretField?.value) throw new Error("Pepper item missing value");
    const value = sodium.from_base64(
      secretField.value,
      sodium.base64_variants.ORIGINAL,
    );
    return { value, version: version || "" };
  }
}
