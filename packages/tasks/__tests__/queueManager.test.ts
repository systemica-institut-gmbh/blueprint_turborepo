import { describe, it, expect, beforeEach, afterEach, mock } from "bun:test";

mock.module("@repo/redis", () => ({
  getRedisConfig: () => ({
    REDIS_HOST: "127.0.0.1",
    REDIS_PORT: 6379,
    REDIS_PASSWORD: undefined,
    REDIS_DB: 0,
    REDIS_MAX_RETRIES_PER_REQUEST: null,
  }),
  connectToRedis: () => ({}),
  pingRedis: () => true,
}));

mock.module("bullmq", () => ({
  Queue: class {},
  FlowProducer: class {},
}));

const { QueueManager } = await import("../src/services/queue");
const { TaskUtils } = await import("../src/utils/task");
const { TaskDuplicateError } = await import("../src/errors/task");

describe("QueueManager.resolveJobOptions", () => {
  it("prefers explicit taskId", () => {
    const options = QueueManager.resolveJobOptions(
      "example-task",
      { id: 1 },
      { taskId: "custom-id" },
    );

    expect(options.jobId).toBe("custom-id");
  });

  it("auto generates deduplication key when enabled", () => {
    const options = QueueManager.resolveJobOptions(
      "example-task",
      { id: 1 },
      { autoDeduplication: true },
    );

    expect(typeof options.jobId).toBe("string");
    expect((options.jobId as string).length).toBeGreaterThan(0);
  });
});

describe("TaskUtils.scheduleBulkWithProtection", () => {
  const originalEnqueue = QueueManager.enqueue;
  const enqueueMock = mock(async () => "job-1");

  beforeEach(() => {
    enqueueMock.mockReset();
    (QueueManager.enqueue as unknown as typeof enqueueMock) = enqueueMock;
  });

  afterEach(() => {
    (QueueManager.enqueue as unknown as typeof enqueueMock) = originalEnqueue;
  });

  it("counts scheduled vs skipped duplicates", async () => {
    enqueueMock
      .mockImplementationOnce(async () => "job-1")
      .mockImplementationOnce(async () => {
        throw new TaskDuplicateError("job-1");
      });

    const result = await TaskUtils.scheduleBulkWithProtection("io", [
      { taskType: "example-task", data: { id: 1 }, taskId: "job-1" },
      { taskType: "example-task", data: { id: 1 }, taskId: "job-1" },
    ]);

    expect(result).toEqual({ scheduled: 1, skipped: 1 });
    expect(enqueueMock).toHaveBeenCalledTimes(2);
  });
});
