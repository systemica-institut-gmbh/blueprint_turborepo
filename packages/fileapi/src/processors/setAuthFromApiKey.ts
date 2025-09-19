import { getFileApi, setAuth } from "../configs/fileapiConfig.ts";

export async function setAuthFromApiKey(
  apiKey: string,
  opts?: { signal?: AbortSignal },
): Promise<void> {
  const api = getFileApi();
  const res = await api.post<{ token: string }>("/auth/token", undefined, {
    headers: { "X-API-Key": apiKey },
    signal: opts?.signal,
  });
  if (res.status < 200 || res.status >= 300)
    throw new Error(`Authenticate failed: ${res.status}`);
  const token = res.data?.token;
  if (token) setAuth({ type: "bearer", token });
}
