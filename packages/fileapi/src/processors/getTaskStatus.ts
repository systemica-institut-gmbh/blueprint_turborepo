import { getFileApi } from "../configs/fileapiConfig.ts";

export async function getTaskStatus(
  taskId: string,
  opts?: { signal?: AbortSignal },
): Promise<{
  task_id: string;
  status: string;
  result?: unknown;
  error?: string;
}> {
  const api = getFileApi();
  const res = await api.get(`/tasks/${encodeURIComponent(taskId)}`, {
    signal: opts?.signal,
  });
  if (res.status < 200 || res.status >= 300)
    throw new Error(`Get task status failed: ${res.status}`);
  return res.data as unknown as {
    task_id: string;
    status: string;
    result?: unknown;
    error?: string;
  };
}
