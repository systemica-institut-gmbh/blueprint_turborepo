import { getFileApi } from "../configs/fileapiConfig.ts";

export async function getFeatures(opts?: { signal?: AbortSignal }): Promise<{
  features: Array<{
    name: string;
    description?: string;
    scopes?: string[];
    params?: Record<string, unknown>;
  }>;
}> {
  const api = getFileApi();
  const res = await api.get("/features", { signal: opts?.signal });
  if (res.status < 200 || res.status >= 300)
    throw new Error(`Features fetch failed: ${res.status}`);
  return res.data as unknown as {
    features: Array<{
      name: string;
      description?: string;
      scopes?: string[];
      params?: Record<string, unknown>;
    }>;
  };
}
