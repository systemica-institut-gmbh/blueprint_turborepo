export interface EncryptionConfig {
  useEnvKeys: boolean;
  useEnvPepper: boolean;
  opVault: string;
  opServiceAccountToken?: string;
  opConnectHost?: string;
  opConnectToken?: string;
  logLevel: "debug" | "info" | "warn" | "error";
}
