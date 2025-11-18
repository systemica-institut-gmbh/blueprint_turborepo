export interface FieldEncryptionOptions {
  secret?: boolean;
  lookup?: boolean;
  personal?: boolean;
  hash?: boolean;
}

export interface SchemaEncryptionOptions {
  encryptionField?: string;
  excludeFields?: string[];
}
