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

const addMock = mock(async (job) => job);
const closeMock = mock(async () => {});

mock.module("bullmq", () => ({
  Queue: class {},
  FlowProducer: class {
    add = addMock;
    close = closeMock;
  },
}));

const { FlowManager } = await import("../src/services/flow");
const { QueueManager } = await import("../src/services/queue");

const originalResolve = QueueManager.resolveJobOptions;

beforeEach(() => {
  addMock.mockReset();
  closeMock.mockReset();
  (QueueManager.resolveJobOptions as unknown as typeof addMock) = mock(() => ({
    jobId: "job",
  }));
});

afterEach(async () => {
  (QueueManager.resolveJobOptions as unknown) = originalResolve;
  await FlowManager.close();
});

describe("FlowManager", () => {
  it("transforms nodes and delegates to FlowProducer", async () => {
    await FlowManager.addFlow({
      queueName: "cpu",
      taskType: "render-report",
      data: { id: 1 },
      children: [
        {
          queueName: "io",
          taskType: "email-report",
          data: { id: 1 },
        },
      ],
    });

    expect(addMock).toHaveBeenCalledTimes(1);
    const payload = addMock.mock.calls[0][0];
    expect(payload.queueName).toBe("cpu");
    expect(payload.children?.[0]?.queueName).toBe("io");
  });
});
