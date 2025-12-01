import { Worker, Job } from "bullmq";
import { TaskConfig } from "../configs/task";
import { QueueManager } from "./queue";
import type { ProcessorMap, TaskProcessor, TaskName } from "../types/task";
import type { RunnerOptions, TaskHooks } from "../interfaces/task";
import { TaskProcessorNotFoundError } from "../errors/task";

export class TaskRunner {
  private runner: Worker | null = null;
  private processors: ProcessorMap = {};
  private hooks: TaskHooks = {};
  private options: RunnerOptions;
  private isStarted = false;
  private activeControllers = new Map<string, AbortController>();

  constructor(options: RunnerOptions) {
    this.options = options;
    this.initializeProcessors();
  }

  /**
   * Initialize processors (empty by default, to be injected by worker app)
   */
  private initializeProcessors(): void {
    this.processors = {};

    TaskConfig.getLogger().info(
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
   * Replace the entire processor map
   */
  setProcessors(map: ProcessorMap): void {
    this.processors = { ...map };
  }

  /**
   * Register a single processor
   */
  registerProcessor(taskType: TaskName, processor: TaskProcessor): void {
    this.processors[taskType] = processor;
  }

  /**
   * Register multiple processors
   */
  registerProcessors(map: ProcessorMap): void {
    this.processors = { ...this.processors, ...map };
  }

  /**
   * Clear all processors
   */
  clearProcessors(): void {
    this.processors = {};
  }

  /**
   * Get underlying BullMQ worker instance
   */
  getWorker(): Worker | null {
    return this.runner;
  }

  /**
   * Start the runner
   */
  async start(): Promise<void> {
    if (this.isStarted) {
      throw new Error("Runner already started");
    }

    // Ensure queue exists
    QueueManager.getQueue(this.options.queueName);

    // Create runner
    this.runner = new Worker(
      this.options.queueName,
      async (job: Job) => this.processTask(job),
      {
        connection: TaskConfig.get().connection,
        concurrency: this.options.concurrency,
        name: this.options.name,
        useWorkerThreads: this.options.useWorkerThreads ?? true,
        limiter: this.options.limiter,
      },
    );

    if (this.options.enableDefaultLogging) {
      this.setupRunnerListeners();
    }
    this.isStarted = true;

    TaskConfig.getLogger().info(
      `Started runner "${this.options.name}" for queue "${this.options.queueName}" with concurrency ${this.options.concurrency}`,
    );
  }

  /**
   * Process individual tasks by routing to correct processor
   */
  private async processTask(job: Job): Promise<void> {
    const { name: taskType, data } = job;
    const abortController = new AbortController();

    if (job.id) {
      this.activeControllers.set(job.id, abortController);
    }

    // Call onStart hook
    if (this.hooks.onStart) {
      this.hooks.onStart(taskType, data);
    }

    try {
      const processor = this.processors[taskType];

      if (!processor) {
        throw new TaskProcessorNotFoundError(taskType);
      }

      // Process the task - validation happens inside processor
      const result = await processor(data, job, {
        signal: abortController.signal,
      });

      // Update task progress if result exists
      if (typeof result !== "undefined") {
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
    } finally {
      if (job.id) {
        const controller = this.activeControllers.get(job.id);
        controller?.abort();
        this.activeControllers.delete(job.id);
      } else {
        abortController.abort();
      }
    }
  }

  /**
   * Setup runner event listeners for monitoring
   */
  private setupRunnerListeners(): void {
    if (!this.runner) return;

    this.runner.on("completed", (job) => {
      TaskConfig.getLogger().info(
        `[${this.options.name}] Task ${job.id} completed: ${job.name}`,
      );
    });

    this.runner.on("failed", (job, err) => {
      TaskConfig.getLogger().error(
        `[${this.options.name}] Task ${job?.id} failed: ${job?.name}`,
        err.message,
      );
    });

    this.runner.on("error", (err) => {
      TaskConfig.getLogger().error(`[${this.options.name}] Runner error:`, err);
    });

    this.runner.on("stalled", (jobId) => {
      TaskConfig.getLogger().warn(
        `[${this.options.name}] Task ${jobId} stalled`,
      );
    });

    this.runner.on("ready", () => {
      TaskConfig.getLogger().info(`[${this.options.name}] Runner ready`);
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
  hasProcessor(taskType: TaskName): boolean {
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

    TaskConfig.getLogger().info(
      `Shutting down runner "${this.options.name}"...`,
    );

    await this.runner.close();

    this.runner = null;
    this.isStarted = false;

    TaskConfig.getLogger().info(
      `Runner "${this.options.name}" shut down gracefully`,
    );
  }

  /**
   * Pause the runner - stop processing new tasks but keep connection
   */
  async pause(): Promise<void> {
    if (this.runner) {
      await this.runner.pause();
      TaskConfig.getLogger().info(`Runner "${this.options.name}" paused`);
    }
  }

  /**
   * Resume the runner - start processing tasks again
   */
  async resume(): Promise<void> {
    if (this.runner) {
      await this.runner.resume();
      TaskConfig.getLogger().info(`Runner "${this.options.name}" resumed`);
    }
  }
}
