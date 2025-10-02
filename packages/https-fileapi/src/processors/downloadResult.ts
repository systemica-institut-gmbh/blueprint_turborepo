import { getFileApi } from "../configs/fileapi";

export async function downloadResult(
  taskId: string,
  opts?: { signal?: AbortSignal },
): Promise<ArrayBuffer> {
  const api = getFileApi();

  const res = await api.get(`/files/${encodeURIComponent(taskId)}`, {
    signal: opts?.signal,
  });

  if (res.status < 200 || res.status >= 300)
    throw new Error(`Download failed: ${res.status}`);

  // For https client, we need to handle the response differently
  // The response data will be the ArrayBuffer directly
  return res.data as ArrayBuffer;
}
