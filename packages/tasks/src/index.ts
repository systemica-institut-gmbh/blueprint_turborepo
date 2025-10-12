// packages/tasks/src/index.ts

// Main processors
export { manageQueueProcessor } from "./processors/manageQueue";
export { TaskRunner } from "./processors/manageRunner";

// Utilities
export { TaskUtils } from "./utils/task";

// Monitoring
export { setupBullBoardMonitoring } from "./bullboard";

// Configuration (for advanced usage)
export {
  redisConnection,
  defaultTaskOptions,
  registerQueueForMonitoring,
  getRegisteredQueues,
  unregisterQueueFromMonitoring,
} from "./configs/task";

// Types
export type { TaskProcessor, ProcessorMap } from "./types/task";

// Interfaces
export type {
  TaskOptions,
  TaskInfo,
  RunnerOptions,
  TaskHooks,
  BulkTask,
  BulkTaskResult,
} from "./interfaces/task";