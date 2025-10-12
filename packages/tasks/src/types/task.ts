// packages/tasks/src/types/task.ts

export type TaskProcessor = (data: any) => Promise<any>;

// Map of task types to their processors
export type ProcessorMap = Record<string, TaskProcessor>;