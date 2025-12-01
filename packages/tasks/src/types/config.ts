import type { ConnectionOptions } from "bullmq";
import type { IORedis } from "@repo/redis";

export interface Logger {
  info(message: string, ...args: any[]): void;
  error(message: string, ...args: any[]): void;
  warn(message: string, ...args: any[]): void;
  debug(message: string, ...args: any[]): void;
}

export interface TaskLibConfig {
  connection: ConnectionOptions | IORedis;
  logger?: Logger;
  defaultJobOptions?: {
    attempts?: number;
    backoff?: { type: string; delay: number };
    removeOnComplete?: number | boolean;
    removeOnFail?: boolean | number;
  };
}
