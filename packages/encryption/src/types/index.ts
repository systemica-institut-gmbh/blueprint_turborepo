/**
 * Core types for the @rrfo/encryption library
 */

/**
 * Represents an encrypted envelope containing ciphertext and wrapped DEKs
 */
export interface Envelope {
  /** Encrypted data */
  ciphertext: string;
  /** Algorithm used for encryption */
  algorithm: "XChaCha20-Poly1305";
  /** Data Encryption Key wrapped with KEK1 */
  wrappedDEK1: WrappedKey;
  /** Data Encryption Key wrapped with KEK2 */
  wrappedDEK2: WrappedKey;
  /** Timestamp of encryption */
  timestamp: string;
  /** Optional metadata */
  metadata?: Record<string, any>;
}

/**
 * Represents a wrapped key with version information
 */
export interface WrappedKey {
  /** Base64 encoded wrapped key material */
  data: string;
  /** Version identifier of the KEK used for wrapping */
  kekVersion: string;
  /** Nonce used for wrapping */
  nonce: string;
  /** Key ID of the KEK used for wrapping (e.g., 'KEK1' or 'KEK2') */
  kid: string;
  /** Algorithm identifier for the wrapping AEAD */
  alg: string;
  /** Wrapping format/version identifier */
  wrapVersion: string;
  /** Optional context label for domain separation */
  context?: string;
}

/**
 * Key Encryption Key with version metadata
 */
export interface KEK {
  /** Raw key material (32 bytes for XChaCha20) */
  key: Uint8Array;
  /** Version identifier (e.g., 'v1', 'v2') */
  version: string;
  /** Key ID (e.g., 'KEK1', 'KEK2') */
  id: string;
}

/**
 * Configuration for the encryption library
 */
export interface EncryptionConfig {
  /** Use environment variables instead of 1Password */
  useEnvKeys?: boolean;
  /** 1Password vault name */
  opVault?: string;
  /** 1Password service account token */
  opServiceAccountToken?: string;
  /** 1Password Connect host */
  opConnectHost?: string;
  /** 1Password Connect token */
  opConnectToken?: string;
  /** Logging level */
  logLevel?: "debug" | "info" | "warn" | "error";
  /** Use environment pepper for hashing instead of 1Password */
  useEnvPepper?: boolean;
}

/**
 * Options for Mongoose schema encryption
 */
export interface SchemaEncryptionOptions {
  /** Fields to exclude from encryption */
  excludeFields?: string[];
  /** Custom encryption metadata field name */
  encryptionField?: string;
}

/**
 * Mongoose field encryption options
 */
export interface FieldEncryptionOptions {
  /** Whether to encrypt this field (default: true for all fields) */
  secret?: boolean;
  /** Whether to hash this field with Argon2id instead of encrypting */
  hash?: boolean;
  /** Whether to create a searchable blind index */
  lookup?: boolean;
  /** Whether this field contains PII (informational only) */
  personal?: boolean;
}

/**
 * Dashboard status information
 */
export interface VaultStatus {
  /** List of available KEKs */
  keks: KEKStatus[];
  /** Environment configuration */
  environment: EnvironmentInfo;
  /** Connection status */
  connectivity: ConnectivityStatus;
}

export interface KEKStatus {
  /** KEK name (e.g., 'KEK1', 'KEK2') */
  name: string;
  /** Current version */
  currentVersion: string;
  /** Source of the key */
  source: "onepassword" | "environment";
  /** Whether the key is active */
  active: boolean;
  /** Last updated timestamp */
  lastUpdated?: string;
}

export interface EnvironmentInfo {
  /** Vault name */
  vault: string;
  /** Whether environment override is enabled */
  envOverrideEnabled: boolean;
  /** Current mode */
  mode: "production" | "development";
}

export interface ConnectivityStatus {
  /** Whether connected to 1Password */
  onePasswordConnected: boolean;
  /** Last check timestamp */
  lastCheck: string;
  /** Error message if any */
  error?: string;
}

/**
 * Error types
 */
export class EncryptionError extends Error {
  constructor(
    message: string,
    public code: string,
  ) {
    super(message);
    this.name = "EncryptionError";
  }
}

export class KeyManagementError extends Error {
  constructor(
    message: string,
    public code: string,
  ) {
    super(message);
    this.name = "KeyManagementError";
  }
}
