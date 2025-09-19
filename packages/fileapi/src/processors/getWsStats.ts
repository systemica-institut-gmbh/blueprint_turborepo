import { getFileApi } from "../configs/fileapiConfig.ts";

export async function getWsStats(opts?: {
  signal?: AbortSignal;
}): Promise<Record<string, unknown>> {
  const api = getFileApi();
  const res = await api.get("/ws/stats", { signal: opts?.signal });
  if (res.status < 200 || res.status >= 300)
    throw new Error(`WS stats failed: ${res.status}`);
  return res.data as Record<string, unknown>;
}
