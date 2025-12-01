// packages/tasks/src/errors.ts

export class TaskDuplicateError extends Error {
  constructor(taskId?: string) {
    super(
      taskId
        ? `Task with ID "${taskId}" already exists`
        : "Task already exists",
    );
    this.name = "TaskDuplicateError";
  }
}

export class TaskProcessorNotFoundError extends Error {
  constructor(taskType: string) {
    super(`No processor found for task type: ${taskType}`);
    this.name = "TaskProcessorNotFoundError";
  }
}
