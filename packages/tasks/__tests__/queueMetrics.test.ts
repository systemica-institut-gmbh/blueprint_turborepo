import { describe, it, expect, mock, afterEach } from "bun:test";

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

const { QueueMetrics } = await import("../src/services/metrics");
const { QueueManager } = await import("../src/services/queue");

const originalGetStats = QueueManager.getQueueStats;

afterEach(() => {
  (QueueManager.getQueueStats as unknown) = originalGetStats;
});

describe("QueueMetrics", () => {
  it("invokes callback with stats snapshot", async () => {
    const stats = {
      queueName: "io",
      waiting: 1,
      active: 2,
      completed: 3,
      failed: 0,
      delayed: 0,
    };

    (QueueManager.getQueueStats as unknown as typeof mock) = mock(
      async () => stats,
    );

    const onSample = mock(() => {});
    const metrics = new QueueMetrics({
      queueNames: ["io"],
      onSample,
      intervalMs: 1,
    });

    await metrics.sampleOnce();
    metrics.stop();

    expect(onSample).toHaveBeenCalledTimes(1);
    expect(onSample.mock.calls[0][0]).toEqual([stats]);
  });
});
