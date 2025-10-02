import { getFileApi } from "../configs/fileapi";
import type { FeaturesResponse } from "../types/fileapi";

export async function getFeatures(opts?: {
  signal?: AbortSignal;
}): Promise<FeaturesResponse> {
  const api = getFileApi();
  const res = await api.get("/features", { signal: opts?.signal });
  if (res.status < 200 || res.status >= 300)
    throw new Error(`Features fetch failed: ${res.status}`);
  return res.data as FeaturesResponse;
}
