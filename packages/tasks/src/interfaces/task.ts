// packages/tasks/src/interfaces/task.ts
import type { JobsOptions, RepeatOptions, WorkerOptions } from "bullmq";
import type { TaskName, TaskPayload } from "../types/task";

// Task options interface
export interface TaskOptions extends Omit<JobsOptions, "jobId" | "repeat"> {
  taskId?: string;
  deduplicationKey?: string;
  autoDeduplication?: boolean;
}

// Task information interface
export interface TaskInfo<TName extends TaskName = TaskName> {
  id: string;
  name: TName;
  data: TaskPayload<TName>;
  progress: number | string | object | boolean;
  attemptsMade: number;
  finishedOn?: number;
  processedOn?: number;
  failedReason?: string;
}

// Runner configuration options
export interface RunnerOptions {
  queueName: string;
  concurrency: number;
  name: string;
  enableDefaultLogging?: boolean;
  limiter?: WorkerOptions["limiter"];
  useWorkerThreads?: boolean;
}

// Task hooks for lifecycle events
export interface TaskHooks {
  onStart?: (taskType: TaskName, data: TaskPayload) => void;
  onComplete?: (taskType: TaskName, data: TaskPayload) => void;
  onFailed?: (taskType: TaskName, error: Error, data: TaskPayload) => void;
}

// Bulk task interface
export interface BulkTask<TName extends TaskName = TaskName> {
  taskType: TName;
  data: TaskPayload<TName>;
  taskId?: string;
  options?: TaskOptions;
}

// Bulk task result
export interface BulkTaskResult {
  scheduled: number;
  skipped: number;
}

export interface RepeatTaskConfig<TName extends TaskName = TaskName> {
  queueName: string;
  taskType: TName;
  data: TaskPayload<TName>;
  repeat: RepeatOptions;
  options?: TaskOptions;
}

export interface QueueStatsSnapshot {
  queueName: string;
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
}

export interface QueueMetricsConfig {
  queueNames: string[];
  intervalMs?: number;
  onSample: (stats: QueueStatsSnapshot[]) => void;
  onError?: (error: unknown) => void;
}
