// packages/tasks/src/configs/task.ts

import { Queue, type ConnectionOptions } from "bullmq";

// Redis connection configuration
export const redisConnection: ConnectionOptions = {
  host: process.env.REDIS_HOST || "localhost",
  port: parseInt(process.env.REDIS_PORT || "6379"),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || "0"),
  retryDelayOnFailover: 100,
  enableReadyCheck: false,
  maxRetriesPerRequest: null,
};

// Default task options with updated retry policy
export const defaultTaskOptions = {
  attempts: parseInt(process.env.TASK_RETRY_ATTEMPTS || "10"),
  backoff: {
    type: "exponential" as const,
    delay: parseInt(process.env.TASK_RETRY_DELAY || "5000"),
  },
  removeOnComplete: parseInt(process.env.TASK_KEEP_COMPLETED || "10"),
  removeOnFail: false, // Never auto-remove failed tasks
};

// Queue registry for monitoring
const registeredQueues = new Map<string, Queue>();

export function registerQueueForMonitoring(name: string, queue: Queue) {
  if (!registeredQueues.has(name)) {
    registeredQueues.set(name, queue);
    console.log(`Registered queue "${name}" for monitoring`);
  }
}

export function getRegisteredQueues() {
  return Array.from(registeredQueues.values());
}

export function unregisterQueueFromMonitoring(name: string) {
  const queue = registeredQueues.get(name);
  if (queue) {
    registeredQueues.delete(name);
    console.log(`Unregistered queue "${name}" from monitoring`);
  }
}