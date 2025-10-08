export function requireEnvStr(name: string): string {
  const value = process.env[name];
  if (!value || String(value).trim() === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function requireEnvNum(name: string): number {
  const raw = requireEnvStr(name);
  const value = Number(raw);
  if (Number.isNaN(value)) {
    throw new Error(`Environment variable ${name} must be a valid number`);
  }
  return value;
}
