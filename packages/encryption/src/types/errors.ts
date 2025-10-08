export class EncryptionError extends Error {
  code: string;
  constructor(message: string, code: string) {
    super(message);
    this.name = "EncryptionError";
    this.code = code;
  }
}

export class KeyManagementError extends Error {
  code: string;
  constructor(message: string, code: string) {
    super(message);
    this.name = "KeyManagementError";
    this.code = code;
  }
}
