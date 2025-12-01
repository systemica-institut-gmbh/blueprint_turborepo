// packages/tasks/src/types/task.ts
import type { Job } from "bullmq";

/**
 * Consumers can augment this interface via declaration merging to provide
 * strongly typed payloads per task name.
 */
export interface TaskDefinitions {
  [taskName: string]: Record<string, unknown>;
}

type ResolvedTaskName = Extract<keyof TaskDefinitions, string>;

export type TaskName = [ResolvedTaskName] extends [never]
  ? string
  : ResolvedTaskName;

export type TaskPayload<TName extends TaskName = TaskName> =
  TName extends keyof TaskDefinitions
    ? TaskDefinitions[TName]
    : Record<string, unknown>;

export interface TaskContext {
  signal: AbortSignal;
}

export type TaskProcessor<TName extends TaskName = TaskName> = (
  data: TaskPayload<TName>,
  job?: Job<TaskPayload<TName>>,
  context?: TaskContext,
) => Promise<unknown>;

// Map of task types to their processors
export type ProcessorMap = Partial<Record<TaskName, TaskProcessor>>;
