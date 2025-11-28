import type { TaskLibConfig, Logger } from "../types/config";
import { getRedisConfig } from "@repo/redis";
import type { Queue } from "bullmq";

const {
  REDIS_HOST,
  REDIS_PORT,
  REDIS_PASSWORD,
  REDIS_DB,
  REDIS_MAX_RETRIES_PER_REQUEST,
} = getRedisConfig();

// Default Logger
const defaultLogger: Logger = {
  info: console.log,
  error: console.error,
  warn: console.warn,
  debug: console.debug,
};

// Singleton configuration
class ConfigurationManager {
  private config: TaskLibConfig = {
    connection: {
      host: REDIS_HOST,
      port: REDIS_PORT,
      password: REDIS_PASSWORD,
      db: REDIS_DB,
      retryDelayOnFailover: 100,
      enableReadyCheck: false,
      maxRetriesPerRequest: REDIS_MAX_RETRIES_PER_REQUEST,
    },
    logger: defaultLogger,
    defaultJobOptions: {
      attempts: parseInt(process.env.TASK_RETRY_ATTEMPTS || "10"),
      backoff: {
        type: "exponential",
        delay: parseInt(process.env.TASK_RETRY_DELAY || "5000"),
      },
      removeOnComplete: parseInt(process.env.TASK_KEEP_COMPLETED || "100"),
      removeOnFail: false,
    },
  };

  private mergeConfig(
    base: TaskLibConfig,
    overrides: Partial<TaskLibConfig> = {},
  ): TaskLibConfig {
    // Merge defaultJobOptions with deep merge for backoff
    const mergedDefaultOptions =
      overrides.defaultJobOptions || base.defaultJobOptions
        ? {
            ...base.defaultJobOptions,
            ...overrides.defaultJobOptions,
            backoff:
              overrides.defaultJobOptions?.backoff ??
              base.defaultJobOptions?.backoff,
          }
        : undefined;

    return {
      ...base,
      ...overrides,
      connection: overrides.connection ?? base.connection,
      logger: overrides.logger ?? base.logger ?? defaultLogger,
      defaultJobOptions: mergedDefaultOptions,
    };
  }

  private cloneConfig(config: TaskLibConfig): TaskLibConfig {
    return {
      connection: config.connection,
      logger: config.logger,
      defaultJobOptions: config.defaultJobOptions
        ? {
            ...config.defaultJobOptions,
            backoff: config.defaultJobOptions.backoff
              ? {
                  type: config.defaultJobOptions.backoff.type,
                  delay: config.defaultJobOptions.backoff.delay,
                }
              : undefined,
          }
        : undefined,
    };
  }

  get(): TaskLibConfig {
    return this.config;
  }

  set(newConfig: Partial<TaskLibConfig>) {
    this.config = this.mergeConfig(this.config, newConfig);
  }

  snapshot(): TaskLibConfig {
    return this.cloneConfig(this.config);
  }

  restore(snapshot: TaskLibConfig): void {
    this.config = this.cloneConfig(snapshot);
  }

  async runWith<T>(
    overrides: Partial<TaskLibConfig>,
    fn: () => Promise<T> | T,
  ): Promise<T> {
    const previous = this.snapshot();
    this.set(overrides);
    try {
      return await fn();
    } finally {
      this.restore(previous);
    }
  }

  getLogger(): Logger {
    return this.config.logger || defaultLogger;
  }
}

export const TaskConfig = new ConfigurationManager();

// Queue registry for monitoring
const registeredQueues = new Map<string, Queue>();

export function registerQueueForMonitoring(name: string, queue: Queue) {
  if (!registeredQueues.has(name)) {
    registeredQueues.set(name, queue);
    TaskConfig.getLogger().info(`Registered queue "${name}" for monitoring`);
  }
}

export function getRegisteredQueues() {
  return Array.from(registeredQueues.values());
}

export function unregisterQueueFromMonitoring(name: string) {
  const queue = registeredQueues.get(name);
  if (queue) {
    registeredQueues.delete(name);
    TaskConfig.getLogger().info(`Unregistered queue "${name}" from monitoring`);
  }
}
