// packages/tasks/src/index.ts

// Core services
export { QueueManager } from "./services/queue";
export { TaskRunner } from "./services/taskRunner";
export { FlowManager } from "./services/flow";
export { QueueMetrics } from "./services/metrics";

// Utilities
export { TaskUtils } from "./utils/task";

// Monitoring
export { setupBullBoardMonitoring } from "./bullboard";

// Configuration (for advanced usage)
export {
  TaskConfig,
  registerQueueForMonitoring,
  getRegisteredQueues,
  unregisterQueueFromMonitoring,
} from "./configs/task";

// Errors
export { TaskDuplicateError, TaskProcessorNotFoundError } from "./errors/task";

// Types
export type {
  TaskProcessor,
  ProcessorMap,
  TaskDefinitions,
  TaskName,
  TaskPayload,
} from "./types/task";

// Interfaces
export type {
  TaskOptions,
  TaskInfo,
  RunnerOptions,
  TaskHooks,
  BulkTask,
  BulkTaskResult,
  RepeatTaskConfig,
  QueueMetricsConfig,
} from "./interfaces/task";

export type { FlowJobNode } from "./services/flow";
