import { getFileApi, getConfig } from "../configs/fileapi.ts";

export async function getWsStats(opts?: {
  signal?: AbortSignal;
}): Promise<Record<string, unknown>> {
  const cfg = getConfig();

  // Check if websocket functionality is enabled via config
  const websocketConfig = cfg.websocket as
    | { enabled?: boolean; statsCheck?: boolean }
    | undefined;
  if (!websocketConfig?.enabled || !websocketConfig?.statsCheck) {
    throw new Error("WebSocket stats check is not enabled in configuration");
  }

  try {
    const api = getFileApi();
    const res = await api.get("/ws/stats", { signal: opts?.signal });

    if (res.status < 200 || res.status >= 300) {
      throw new Error(`WebSocket stats check failed: ${res.status}`);
    }

    return res.data as Record<string, unknown>;
  } catch (error) {
    // Provide more detailed error information for websocket stats issues
    if (error instanceof Error) {
      throw new Error(`WebSocket stats check failed: ${error.message}`);
    }
    throw new Error("WebSocket stats check failed: Unknown error");
  }
}
