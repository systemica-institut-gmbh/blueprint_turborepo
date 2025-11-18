export function requireEnvStr(name: string): string {
  const value = process.env[name];
  if (!value || String(value).trim() === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function requireEnvNum(name: string, fallback?: number): number {
  const raw = process.env[name];
  if (raw === undefined || String(raw).trim() === "") {
    if (fallback !== undefined) return fallback;
    throw new Error(`Missing required environment variable: ${name}`);
  }
  const value = Number(raw);
  if (Number.isNaN(value)) {
    if (fallback !== undefined) return fallback;
    throw new Error(`Environment variable ${name} must be a valid number`);
  }
  return value;
}

export function requireEnvBool(
  name: string,
  fallback?: boolean,
): boolean | undefined {
  const raw = optionalEnvStr(name);
  if (raw === undefined) return fallback;
  const s = raw.toLowerCase();
  if (["1", "true", "yes", "on"].includes(s)) return true;
  if (["0", "false", "no", "off"].includes(s)) return false;
  return fallback;
}

export function optionalEnvStr(name: string): string | undefined {
  const value = process.env[name];
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function optionalEnvNum(name: string): number | undefined {
  const raw = optionalEnvStr(name);
  if (raw === undefined) return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}
