// packages/tasks/src/processors/manageQueue.ts

import { Queue } from "bullmq";
import type { JobsOptions } from "bullmq";
import { redisConnection, defaultTaskOptions, registerQueueForMonitoring } from "../configs/task";
import type { TaskOptions, TaskInfo } from "../interfaces/task";

export class manageQueueProcessor {
  private static queues = new Map<string, Queue>();

  /**
   * Get or create a queue instance
   */
  static getQueue(queueName: string): Queue {
    if (!this.queues.has(queueName)) {
      const queue = new Queue(queueName, { 
        connection: redisConnection,
        defaultJobOptions: defaultTaskOptions
      });
      
      this.queues.set(queueName, queue);
      registerQueueForMonitoring(queueName, queue);
    }
    
    return this.queues.get(queueName)!;
  }

  /**
   * Enqueue a task to specified queue
   */
  static async enqueue(
    queueName: string,
    taskType: string, 
    data: any, 
    options: TaskOptions = {}
  ): Promise<string> {
    const queue = this.getQueue(queueName);
    
    const taskOptions: JobsOptions = {
      ...defaultTaskOptions,
      ...options,
      jobId: options.taskId, // Map taskId to BullMQ's jobId
    };

    try {
      const task = await queue.add(taskType, data, taskOptions);
      return task.id!;
    } catch (error) {
      // If taskId already exists, BullMQ throws error
      if (error instanceof Error && error.message.includes('duplicate')) {
        throw new Error(`Task with ID ${options.taskId} already exists`);
      }
      throw error;
    }
  }

  /**
   * Get task status from specified queue
   */
  static async getStatus(queueName: string, taskId: string): Promise<TaskInfo | null> {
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
  static async moveToFailed(queueName: string, taskId: string): Promise<boolean> {
    const queue = this.getQueue(queueName);
    const task = await queue.getJob(taskId);
    
    if (!task) return false;

    try {
      await task.moveToFailed(new Error('Moved to failed manually'), '0');
      return true;
    } catch (error) {
      console.error('Failed to move task to failed state:', error);
      return false;
    }
  }

  /**
   * Retry failed task
   */
  static async retryFailedTask(queueName: string, taskId: string): Promise<boolean> {
    const queue = this.getQueue(queueName);
    const task = await queue.getJob(taskId);
    
    if (!task || !task.failedReason) return false;

    try {
      await task.retry();
      return true;
    } catch (error) {
      console.error('Failed to retry task:', error);
      return false;
    }
  }

  /**
   * Transform data and retry failed task
   */
  static async transformAndRetryFailedTask(
    queueName: string,
    taskId: string, 
    newData: any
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
      console.error('Failed to transform and retry task:', error);
      return false;
    }
  }

  /**
   * Purge old failed tasks (automated only if older than 90 days)
   */
  static async purgeFailedTasks(queueName: string, olderThanDays = 90): Promise<number> {
    const queue = this.getQueue(queueName);
    const cutoffTime = Date.now() - (olderThanDays * 24 * 60 * 60 * 1000);
    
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

    // Can only cancel tasks that are waiting, delayed, or failed
    const state = await task.getState();
    if (['waiting', 'delayed', 'failed'].includes(state)) {
      await task.remove();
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
      Array.from(this.queues.keys()).map(queueName => 
        this.getQueueStats(queueName)
      )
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
    const closePromises = Array.from(this.queues.values()).map(queue => queue.close());
    await Promise.all(closePromises);
    this.queues.clear();
  }

  /**
   * List all active queue names
   */
  static getActiveQueueNames(): string[] {
    return Array.from(this.queues.keys());
  }
}