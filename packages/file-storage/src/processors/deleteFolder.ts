import { getBunnyApi as bunnyApi } from "../configs/bunny";

/**
 * Deletes a Bunny Storage directory prefix recursively using a single DELETE call.
 * Bunny's API deletes directories recursively when a directory path is provided.
 */
export const deleteFolder = async (prefix: string): Promise<void> => {
  const api = bunnyApi();
  const normalized = prefix.replace(/^\/+/, "");
  // Strategy: DELETE the directory path with a trailing '/'.
  const path = normalized.endsWith("/") ? normalized : `${normalized}/`;
  try {
    const res = await api.delete(path);
    // Per docs: 200 success, 400 failed, 404 not found
    if (res.status === 200) return;
    if (res.status === 404) return; // treat not found as no-op
    if (res.status === 400) throw new Error("Object delete failed");
    throw new Error(`Failed to delete folder. Status: ${res.status}`);
  } catch (error: unknown) {
    const anyErr = error as { response?: { status?: number }; status?: number };
    const status = anyErr?.response?.status ?? anyErr?.status;
    if (status === 404) return; // treat not found as no-op
    if (status === 400) throw new Error("Object delete failed");
    throw error;
  }
};
