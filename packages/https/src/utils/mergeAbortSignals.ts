/**
 * Merge an external AbortSignal with a controller's signal.
 * Returns a function to cleanup listeners.
 */
export function mergeAbortSignals(
  external: AbortSignal | undefined,
  controller: AbortController,
): () => void {
  if (!external) return () => {};
  const onAbort = () => controller.abort(external.reason);
  if (external.aborted) {
    controller.abort(external.reason);
    return () => {};
  }
  external.addEventListener("abort", onAbort);
  return () => external.removeEventListener("abort", onAbort);
}
