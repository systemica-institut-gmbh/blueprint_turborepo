// packages/tasks/src/interfaces/task.ts

// Task options interface
export interface TaskOptions { 
  taskId?: string;
  delay?: number;
  attempts?: number;
  backoff?: {
    type: 'exponential' | 'fixed';
    delay: number;
  };
  priority?: number;
}

// Task information interface
export interface TaskInfo {
  id: string;
  name: string;
  data: any;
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
}

// Task hooks for lifecycle events
export interface TaskHooks {
  onStart?: (taskType: string, data: any) => void;
  onComplete?: (taskType: string, data: any) => void;
  onFailed?: (taskType: string, error: Error, data: any) => void;
}

// Bulk task interface
export interface BulkTask {
  taskType: string;
  data: any;
  taskId: string;
  options?: TaskOptions;
}

// Bulk task result
export interface BulkTaskResult {
  scheduled: number;
  skipped: number;
}