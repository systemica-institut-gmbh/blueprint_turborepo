export function computeBackoff(
  attempt: number,
  baseMs: number,
  maxMs?: number,
  jitterRatio = 0.2,
): number {
  const exp = Math.min(attempt, 10);
  const raw = baseMs * Math.pow(2, exp - 1);
  const jitter = raw * jitterRatio * Math.random();
  const delay = raw + jitter;
  return Math.min(maxMs ?? Number.MAX_SAFE_INTEGER, Math.floor(delay));
}

export async function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return;
  const start = performance.now();
  let remaining = ms;
  while (remaining > 0) {
    if (signal?.aborted) {
      throw signal.reason ?? new DOMException("AbortError", "AbortError");
    }
    const delay = Math.ceil(Math.max(remaining, 0));
    await new Promise<void>((resolve, reject) => {
      // eslint-disable-next-line prefer-const
      let timer: ReturnType<typeof setTimeout> | undefined;
      const onAbort = () => {
        cleanup();
        reject(signal?.reason ?? new DOMException("AbortError", "AbortError"));
      };
      const cleanup = () => {
        if (timer !== undefined) clearTimeout(timer);
        signal?.removeEventListener("abort", onAbort);
      };

      timer = setTimeout(() => {
        cleanup();
        resolve();
      }, delay);

      if (signal) {
        if (signal.aborted) {
          cleanup();
          reject(signal.reason ?? new DOMException("AbortError", "AbortError"));
          return;
        }
        signal.addEventListener("abort", onAbort);
      }
    });
    remaining = ms - (performance.now() - start);
  }
}
