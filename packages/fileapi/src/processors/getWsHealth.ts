import { getFileApi } from "../configs/fileapiConfig.ts";

export async function getWsHealth(opts?: {
  signal?: AbortSignal;
}): Promise<{ status?: string }> {
  const api = getFileApi();
  const res = await api.get("/ws/health", { signal: opts?.signal });
  if (res.status < 200 || res.status >= 300)
    throw new Error(`WS health failed: ${res.status}`);
  return res.data as { status?: string };
}
