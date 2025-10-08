import mongoose from "mongoose";

export async function shutdownMongoDb(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    try {
      await mongoose.connection.close();
      console.info("MongoDB connection closed gracefully");
    } catch (err) {
      console.warn("MongoDB graceful shutdown failed", err);
    }
  }
}

let installed = false;
let didShutdown = false;

export function autoGracefulShutdown(): void {
  if (installed) return;
  installed = true;

  const shutdownOnce = async () => {
    if (didShutdown) return;
    didShutdown = true;
    await shutdownMongoDb();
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
