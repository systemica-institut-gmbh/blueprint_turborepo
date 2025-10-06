// packages/tasks/src/utils/task.ts

import { manageQueueProcessor } from "../processors/manageQueue";
import type { TaskOptions, BulkTask, BulkTaskResult } from "../interfaces/task";

export class TaskUtils {

  /**
   * Schedule a single task - simple abstraction over manageQueueProcessor.enqueue()
   */
  static async scheduleTask(
    queueName: string,
    taskType: string,
    data: any,
    options?: TaskOptions
  ): Promise<string> {
    return manageQueueProcessor.enqueue(queueName, taskType, data, options);
  }

  /**
   * Schedule bulk tasks with duplicate protection
   * Perfect for cron scenarios where multiple instances might try to schedule same tasks
   */
  static async scheduleBulkWithProtection(
    queueName: string,
    tasks: BulkTask[]
  ): Promise<BulkTaskResult> {
    let scheduled = 0;
    let skipped = 0;

    for (const task of tasks) {
      try {
        await manageQueueProcessor.enqueue(
          queueName,
          task.taskType,
          task.data,
          { ...task.options, taskId: task.taskId }
        );
        scheduled++;
      } catch (error) {
        // If task with this ID already exists, skip silently
        if (error instanceof Error && error.message.includes('already exists')) {
          skipped++;
        } else {
          // Re-throw unexpected errors
          throw error;
        }
      }
    }

    return { scheduled, skipped };
  }
}