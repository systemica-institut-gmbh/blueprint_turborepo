import { getFileApi } from "../configs/fileapiConfig.ts";

export async function validateSignature(
  file: Blob | File | ArrayBuffer | Uint8Array,
  opts?: { signal?: AbortSignal },
): Promise<{ valid: boolean; [k: string]: unknown }> {
  const api = getFileApi();
  const form = new FormData();
  const filePart =
    file instanceof Blob ? file : new Blob([file as unknown as BlobPart]);
  const name =
    (filePart as unknown as { name?: string })?.name ?? "document.pdf";
  form.append("file", filePart, name);
  const res = await api.post("/files/signatures", form, {
    signal: opts?.signal,
  });
  if (res.status < 200 || res.status >= 300)
    throw new Error(`Signature validation failed: ${res.status}`);
  return res.data as unknown as { valid: boolean; [k: string]: unknown };
}
