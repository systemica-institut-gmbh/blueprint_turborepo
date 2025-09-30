export function computeBackoff(
  attempt: number,
  baseMs: number,
  maxMs?: number,
): number {
  const exp = Math.min(attempt, 10);
  const raw = baseMs * Math.pow(2, exp - 1);
  const jitter = raw * 0.2 * Math.random();
  const delay = raw + jitter;
  return Math.min(maxMs ?? Number.MAX_SAFE_INTEGER, Math.floor(delay));
}

export async function sleep(ms: number): Promise<void> {
  await new Promise((res) => setTimeout(res, ms));
}
