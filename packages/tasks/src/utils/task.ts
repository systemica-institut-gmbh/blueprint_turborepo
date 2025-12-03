import { QueueManager } from "../services/queue";
import { TaskDuplicateError } from "../errors/task";
import type {
  TaskOptions,
  BulkTask,
  BulkTaskResult,
  RepeatTaskConfig,
} from "../interfaces/task";
import type { TaskName, TaskPayload } from "../types/task";

export class TaskUtils {
  /**
   * Schedule a single task - simple abstraction over QueueManager.enqueue()
   */
  static async scheduleTask<TName extends TaskName = TaskName>(
    queueName: string,
    taskType: TName,
    data: TaskPayload<TName>,
    options?: TaskOptions,
  ): Promise<string> {
    return QueueManager.enqueue(queueName, taskType, data, options);
  }

  /**
   * Schedule bulk tasks with duplicate protection
   * Perfect for cron scenarios where multiple instances might try to schedule same tasks
   */
  static async scheduleBulkWithProtection(
    queueName: string,
    tasks: BulkTask[],
  ): Promise<BulkTaskResult> {
    let scheduled = 0;
    let skipped = 0;

    for (const task of tasks) {
      try {
        await QueueManager.enqueue(queueName, task.taskType, task.data, {
          autoDeduplication: true,
          ...task.options,
          taskId: task.taskId,
        });
        scheduled++;
      } catch (error) {
        // If task with this ID already exists, skip silently
        if (error instanceof TaskDuplicateError) {
          skipped++;
        } else {
          // Re-throw unexpected errors
          throw error;
        }
      }
    }

    return { scheduled, skipped };
  }

  /**
   * Schedule a repeatable cron-based task.
   */
  static async scheduleRepeatableTask<TName extends TaskName = TaskName>(
    config: RepeatTaskConfig<TName>,
  ) {
    return QueueManager.scheduleRepeatable(config);
  }
}
