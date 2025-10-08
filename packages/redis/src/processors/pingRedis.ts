import type IORedis from "ioredis";

export async function pingRedis(client: IORedis): Promise<boolean> {
  try {
    const res = await client.ping();
    return res === "PONG";
  } catch {
    return false;
  }
}
