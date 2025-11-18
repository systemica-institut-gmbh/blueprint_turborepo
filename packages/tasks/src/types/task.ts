// packages/tasks/src/types/task.ts
import type { Job } from "bullmq";

export type TaskProcessor = (data: any, job?: Job) => Promise<any>;

// Map of task types to their processors
export type ProcessorMap = Record<string, TaskProcessor>;