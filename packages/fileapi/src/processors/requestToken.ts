import { getFileApi } from "../configs/fileapiConfig.ts";

export async function requestToken(
  apiKey: string,
  opts?: { signal?: AbortSignal },
): Promise<{ token: string }> {
  const api = getFileApi();
  const res = await api.post("/auth/token", undefined, {
    headers: { "X-API-Key": apiKey },
    signal: opts?.signal,
  });
  if (res.status < 200 || res.status >= 300)
    throw new Error(`Issue token failed: ${res.status}`);
  return res.data as { token: string };
}
