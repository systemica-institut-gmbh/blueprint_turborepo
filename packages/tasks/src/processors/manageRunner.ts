// packages/tasks/src/processors/manageRunner.ts

import { Worker, Job } from "bullmq";
import { z } from "zod";
import { redisConnection } from "../configs/task";
import { manageQueueProcessor } from "./manageQueue";
import type { ProcessorMap } from "../types/task";
import type { RunnerOptions, TaskHooks } from "../interfaces/task";

// Import real processor from auth package (public entry)
import {
  generateTotpProcessor,
  sendForgotPasswordEmailProcessor,
} from "@repo/auth";

// Processors with Zod validation inside each processor
const processors: ProcessorMap = {
  "generate-totp": async (data) => {
    // Zod schema validation
    const schema = z.object({
      email: z.email({ message: "Valid email address required" }),
      config: z
        .object({
          length: z.number().min(10).max(32).optional(),
          issuer: z.string().optional(),
          encoding: z.enum(["ascii", "hex", "base32"]).optional(),
          window: z.number().min(0).max(10).optional(),
        })
        .optional(),
      qrCodeOptions: z
        .object({
          errorCorrectionLevel: z.enum(["L", "M", "Q", "H"]).optional(),
          type: z.enum(["image/png", "image/jpeg", "image/webp"]).optional(),
          quality: z.number().min(0).max(1).optional(),
          margin: z.number().min(0).optional(),
          color: z
            .object({
              dark: z.string().optional(),
              light: z.string().optional(),
            })
            .optional(),
          width: z.number().min(1).optional(),
        })
        .optional(),
    });

    // Validate data
    const validatedData = schema.parse(data);
    const { email, config, qrCodeOptions } = validatedData;

    // Call the actual TOTP processor from auth package
    const result = await generateTotpProcessor(email, config, qrCodeOptions);

    console.log(`Generated TOTP for ${email}:`, {
      hasSecret: !!result.secret,
      hasImageUrl: !!result.imageUrl,
    });

    return result;
  },
  "send-forgot-password-email": async (data) => {
    await sendForgotPasswordEmailProcessor(data);
  },
};

export class TaskRunner {
  private runner: Worker | null = null;
  private processors: ProcessorMap = {};
  private hooks: TaskHooks = {};
  private options: RunnerOptions;
  private isStarted = false;

  constructor(options: RunnerOptions) {
    this.options = options;
    this.initializeProcessors();
  }

  /**
   * Initialize processors
   */
  private initializeProcessors(): void {
    this.processors = {
      ...processors,
      // When adding more processors from other packages:
      // ...otherProcessors,
    };

    console.log(
      `Initialized ${Object.keys(this.processors).length} processors:`,
      Object.keys(this.processors),
    );
  }

  /**
   * Set task lifecycle hooks
   */
  setHooks(hooks: TaskHooks): void {
    this.hooks = hooks;
  }

  /**
   * Start the runner
   */
  async start(): Promise<void> {
    if (this.isStarted) {
      throw new Error("Runner already started");
    }

    // Ensure queue exists
    manageQueueProcessor.getQueue(this.options.queueName);

    // Create runner
    this.runner = new Worker(
      this.options.queueName,
      async (job: Job) => this.processTask(job),
      {
        connection: redisConnection,
        concurrency: this.options.concurrency,
        name: this.options.name,
      },
    );

    this.setupRunnerListeners();
    this.isStarted = true;

    console.log(
      `Started runner "${this.options.name}" for queue "${this.options.queueName}" with concurrency ${this.options.concurrency}`,
    );
  }

  /**
   * Process individual tasks by routing to correct processor
   */
  private async processTask(job: Job): Promise<void> {
    const { name: taskType, data } = job;

    // Call onStart hook
    if (this.hooks.onStart) {
      this.hooks.onStart(taskType, data);
    }

    try {
      const processor = this.processors[taskType];

      if (!processor) {
        throw new Error(`No processor found for task type: ${taskType}`);
      }

      // Process the task - validation happens inside processor
      const result = await processor(data);

      // Update task progress if result exists
      if (result) {
        await job.updateProgress(100);
      }

      // Call onComplete hook
      if (this.hooks.onComplete) {
        this.hooks.onComplete(taskType, data);
      }
    } catch (error) {
      // Call onFailed hook
      if (this.hooks.onFailed) {
        this.hooks.onFailed(taskType, error as Error, data);
      }

      throw error; // Re-throw to let BullMQ handle retries
    }
  }

  /**
   * Setup runner event listeners for monitoring
   */
  private setupRunnerListeners(): void {
    if (!this.runner) return;

    this.runner.on("completed", (job) => {
      console.log(
        `[${this.options.name}] Task ${job.id} completed: ${job.name}`,
      );
    });

    this.runner.on("failed", (job, err) => {
      console.error(
        `[${this.options.name}] Task ${job?.id} failed: ${job?.name}`,
        err.message,
      );
    });

    this.runner.on("error", (err) => {
      console.error(`[${this.options.name}] Runner error:`, err);
    });

    this.runner.on("stalled", (jobId) => {
      console.warn(`[${this.options.name}] Task ${jobId} stalled`);
    });

    this.runner.on("ready", () => {
      console.log(`[${this.options.name}] Runner ready`);
    });
  }

  /**
   * Get list of available task types
   */
  getAvailableTaskTypes(): string[] {
    return Object.keys(this.processors);
  }

  /**
   * Check if a processor exists for a task type
   */
  hasProcessor(taskType: string): boolean {
    return taskType in this.processors;
  }

  /**
   * Get runner statistics
   */
  getStats() {
    return {
      name: this.options.name,
      queueName: this.options.queueName,
      concurrency: this.options.concurrency,
      isRunning: this.isStarted && this.runner && !this.runner.closing,
      availableTaskTypes: this.getAvailableTaskTypes(),
    };
  }

  /**
   * Graceful shutdown - complete current tasks, stop accepting new ones
   */
  async shutdown(): Promise<void> {
    if (!this.isStarted || !this.runner) {
      return;
    }

    console.log(`Shutting down runner "${this.options.name}"...`);

    await this.runner.close();

    this.runner = null;
    this.isStarted = false;

    console.log(`Runner "${this.options.name}" shut down gracefully`);
  }

  /**
   * Pause the runner - stop processing new tasks but keep connection
   */
  async pause(): Promise<void> {
    if (this.runner) {
      await this.runner.pause();
      console.log(`Runner "${this.options.name}" paused`);
    }
  }

  /**
   * Resume the runner - start processing tasks again
   */
  async resume(): Promise<void> {
    if (this.runner) {
      await this.runner.resume();
      console.log(`Runner "${this.options.name}" resumed`);
    }
  }
}
