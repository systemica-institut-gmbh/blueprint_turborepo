import type IORedis from "ioredis";

let installed = false;
let didShutdown = false;

export async function shutdownRedis(client?: IORedis): Promise<void> {
  try {
    if (client) {
      await client.quit();
      console.info("Redis connection closed gracefully");
    }
  } catch (err) {
    console.warn("Redis graceful shutdown failed", err);
  }
}

export function autoGracefulShutdown(client: IORedis): void {
  if (installed) return;
  installed = true;

  const shutdownOnce = async () => {
    if (didShutdown) return;
    didShutdown = true;
    await shutdownRedis(client);
  };

  const wrap = () => {
    void shutdownOnce();
  };

  process.on("SIGINT", wrap);
  process.on("SIGTERM", wrap);
  process.on("beforeExit", wrap);
  process.on("uncaughtException", wrap);
  process.on("unhandledRejection", wrap);
}
