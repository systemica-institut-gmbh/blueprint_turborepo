import { getFileApi } from "../configs/fileapiConfig.ts";

export async function downloadResult(
  taskId: string,
  opts?: { signal?: AbortSignal },
): Promise<ArrayBuffer> {
  const api = getFileApi();

  const res = await api.get(`/files/${encodeURIComponent(taskId)}`, {
    responseType: "arraybuffer",
    signal: opts?.signal,
  });

  if (res.status < 200 || res.status >= 300)
    throw new Error(`Download failed: ${res.status}`);

  return res.data as unknown as ArrayBuffer;
}
