import { Queue } from "bullmq";
import type { JobsOptions } from "bullmq";
import { createHash } from "node:crypto";
import { TaskConfig, registerQueueForMonitoring } from "../configs/task";
import { TaskDuplicateError } from "../errors/task";
import type {
  TaskOptions,
  TaskInfo,
  RepeatTaskConfig,
  BulkTask,
} from "../interfaces/task";
import type { TaskName, TaskPayload } from "../types/task";

const AUTO_DEDUP_ENABLED =
  process.env.TASK_AUTO_DEDUP?.toLowerCase() === "true";

export class QueueManager {
  private static queues = new Map<string, Queue>();

  /**
   * Get or create a queue instance
   */
  static getQueue(queueName: string): Queue {
    if (!this.queues.has(queueName)) {
      const config = TaskConfig.get();
      const queue = new Queue(queueName, {
        connection: config.connection,
        defaultJobOptions: config.defaultJobOptions,
      });

      this.queues.set(queueName, queue);
      registerQueueForMonitoring(queueName, queue);
    }

    return this.queues.get(queueName)!;
  }

  /**
   * Enqueue a task to specified queue
   */
  static async enqueue<TName extends TaskName = TaskName>(
    queueName: string,
    taskType: TName,
    data: TaskPayload<TName>,
    options: TaskOptions = {},
  ): Promise<string> {
    const queue = this.getQueue(queueName);

    const taskOptions = this.resolveJobOptions(taskType, data, options);

    try {
      const task = await queue.add(taskType, data, taskOptions);
      return task.id!;
    } catch (error) {
      // If taskId already exists, BullMQ throws error with "duplicate" in message
      if (
        error instanceof Error &&
        (error.message.includes("duplicate") ||
          error.message.includes("already exists"))
      ) {
        throw new TaskDuplicateError(options.taskId);
      }
      throw error;
    }
  }

  /**
   * Schedule a repeatable (cron) task.
   */
  static async scheduleRepeatable<TName extends TaskName = TaskName>(
    config: RepeatTaskConfig<TName>,
  ) {
    const queue = this.getQueue(config.queueName);
    const options = this.resolveJobOptions(
      config.taskType,
      config.data,
      config.options,
    );

    return queue.add(config.taskType, config.data, {
      ...options,
      repeat: config.repeat,
    });
  }

  /**
   * Enqueue a batch of tasks (fan-out).
   */
  static async enqueueBulk(
    queueName: string,
    tasks: BulkTask[],
  ): Promise<string[]> {
    const queue = this.getQueue(queueName);
    const jobEntries = tasks.map(({ taskType, data, options }) => ({
      name: taskType,
      data,
      opts: this.resolveJobOptions(taskType, data, options),
    }));

    const createdJobs = await queue.addBulk(jobEntries);
    return createdJobs.map((job) => job.id!);
  }

  /**
   * Get task status from specified queue
   */
  static async getStatus(
    queueName: string,
    taskId: string,
  ): Promise<TaskInfo | null> {
    const queue = this.getQueue(queueName);
    const task = await queue.getJob(taskId);

    if (!task) return null;

    return {
      id: task.id!,
      name: task.name,
      data: task.data,
      progress: task.progress,
      attemptsMade: task.attemptsMade,
      finishedOn: task.finishedOn,
      processedOn: task.processedOn,
      failedReason: task.failedReason,
    };
  }

  /**
   * Move task to failed state manually
   */
  static async moveToFailed(
    queueName: string,
    taskId: string,
  ): Promise<boolean> {
    const queue = this.getQueue(queueName);
    const task = await queue.getJob(taskId);

    if (!task) return false;

    try {
      await task.moveToFailed(new Error("Moved to failed manually"), "0");
      return true;
    } catch (error) {
      TaskConfig.getLogger().error(
        "Failed to move task to failed state:",
        error,
      );
      return false;
    }
  }

  /**
   * Retry failed task
   */
  static async retryFailedTask(
    queueName: string,
    taskId: string,
  ): Promise<boolean> {
    const queue = this.getQueue(queueName);
    const task = await queue.getJob(taskId);

    if (!task || !task.failedReason) return false;

    try {
      await task.retry();
      return true;
    } catch (error) {
      TaskConfig.getLogger().error("Failed to retry task:", error);
      return false;
    }
  }

  /**
   * Transform data and retry failed task
   */
  static async transformAndRetryFailedTask<TName extends TaskName = TaskName>(
    queueName: string,
    taskId: string,
    newData: TaskPayload<TName>,
  ): Promise<boolean> {
    const queue = this.getQueue(queueName);
    const task = await queue.getJob(taskId);

    if (!task || !task.failedReason) return false;

    try {
      // Update task data
      await task.updateData(newData);
      await task.retry();
      return true;
    } catch (error) {
      TaskConfig.getLogger().error(
        "Failed to transform and retry task:",
        error,
      );
      return false;
    }
  }

  /**
   * Purge old failed tasks (automated only if older than 90 days)
   */
  static async purgeFailedTasks(
    queueName: string,
    olderThanDays = 90,
  ): Promise<number> {
    const queue = this.getQueue(queueName);
    const cutoffTime = Date.now() - olderThanDays * 24 * 60 * 60 * 1000;

    const failedTasks = await queue.getFailed(0, -1);
    let purgedCount = 0;

    for (const task of failedTasks) {
      if (task.timestamp < cutoffTime) {
        await task.remove();
        purgedCount++;
      }
    }

    return purgedCount;
  }

  /**
   * Cancel a pending task
   */
  static async cancelTask(queueName: string, taskId: string): Promise<boolean> {
    const queue = this.getQueue(queueName);
    const task = await queue.getJob(taskId);

    if (!task) return false;

    const state = await task.getState();
    if (["waiting", "delayed", "failed"].includes(state)) {
      await task.remove();
      return true;
    }

    if (state === "active") {
      await task.discard();
      await task.moveToFailed(new Error("Task cancelled"), "0");
      return true;
    }

    return false;
  }

  /**
   * Get queue statistics
   */
  static async getQueueStats(queueName: string) {
    const queue = this.getQueue(queueName);

    const [waiting, active, completed, failed, delayed] = await Promise.all([
      queue.getWaiting(),
      queue.getActive(),
      queue.getCompleted(),
      queue.getFailed(),
      queue.getDelayed(),
    ]);

    return {
      queueName,
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length,
      delayed: delayed.length,
    };
  }

  /**
   * Get statistics for all queues
   */
  static async getAllQueueStats() {
    const stats = await Promise.all(
      Array.from(this.queues.keys()).map((queueName) =>
        this.getQueueStats(queueName),
      ),
    );
    return stats;
  }

  /**
   * Close specific queue connection
   */
  static async closeQueue(queueName: string): Promise<void> {
    const queue = this.queues.get(queueName);
    if (queue) {
      await queue.close();
      this.queues.delete(queueName);
    }
  }

  /**
   * Close all queue connections
   */
  static async closeAll(): Promise<void> {
    const closePromises = Array.from(this.queues.values()).map((queue) =>
      queue.close(),
    );
    await Promise.all(closePromises);
    this.queues.clear();
  }

  /**
   * List all active queue names
   */
  static getActiveQueueNames(): string[] {
    return Array.from(this.queues.keys());
  }

  static resolveJobOptions<TName extends TaskName>(
    taskType: TName,
    data: TaskPayload<TName>,
    options: TaskOptions = {},
  ): JobsOptions {
    const { taskId, deduplicationKey, autoDeduplication, ...bullOptions } =
      options;

    const shouldAutoDedup = autoDeduplication ?? AUTO_DEDUP_ENABLED ?? false;

    const jobId =
      taskId ??
      deduplicationKey ??
      (shouldAutoDedup
        ? this.generateDeduplicationKey(taskType, data)
        : undefined);

    return {
      ...TaskConfig.get().defaultJobOptions,
      ...bullOptions,
      ...(jobId ? { jobId } : {}),
    };
  }

  private static generateDeduplicationKey<TName extends TaskName>(
    taskType: TName,
    data: TaskPayload<TName>,
  ): string {
    return createHash("sha1")
      .update(taskType)
      .update(JSON.stringify(data))
      .digest("hex");
  }
}
