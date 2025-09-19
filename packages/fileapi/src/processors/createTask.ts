import { getFileApi, getConfig } from "../configs/fileapiConfig.ts";

export async function createTask(
  input: {
    file: Blob | File | ArrayBuffer | Uint8Array;
    processing_options?: Record<string, unknown>;
    options?: Record<string, unknown>;
  },
  opts?: { signal?: AbortSignal },
): Promise<{ task_id: string; message?: string }> {
  const api = getFileApi();
  const cfg = getConfig();
  const form = new FormData();
  const filePart =
    input.file instanceof Blob
      ? input.file
      : new Blob([input.file as unknown as BlobPart]);
  const name = (filePart as unknown as { name?: string })?.name ?? "upload.bin";
  form.append("file", filePart, name);

  const merged = {
    ...(cfg["defaultScopes"] as Record<string, unknown> | undefined),
    ...(input.processing_options ?? {}),
    ...(input.options ?? {}),
  };
  const json = JSON.stringify(merged);
  form.append("processing_options", json);
  form.append("options", json);

  const res = await api.post<{ task_id: string; message?: string }>(
    "/tasks",
    form,
    { signal: opts?.signal },
  );
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`Create task failed: ${res.status}`);
  }
  return res.data;
}
