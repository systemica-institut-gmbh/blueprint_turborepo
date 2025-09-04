import { bunnyApi } from "../configs";

/**
 * Recursively deletes all objects under a Bunny Storage directory prefix.
 * The prefix can be with or without leading slash.
 */
export const deleteFolder = async (prefix: string): Promise<void> => {
  const api = bunnyApi();
  const normalized = prefix.replace(/^\/+/, "");

  try {
    const res = await api.get(normalized);
    const entries: Array<any> = Array.isArray(res.data) ? res.data : [];
    for (const entry of entries) {
      const name = entry?.ObjectName as string;
      if (!name) continue;
      const childPath = `${normalized.replace(/\/+$/, "")}/${name}`.replace(/^\/+/, "");
      if (entry?.IsDirectory) {
        await deleteFolder(childPath);
      } else {
        try {
          await api.delete(childPath);
        } catch {}
      }
    }
  } catch {
    // If listing fails (e.g., folder doesn't exist), nothing to delete
  }
};
