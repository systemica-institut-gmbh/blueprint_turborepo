# @repo/tasks

Task orchestration helpers built around BullMQ with batteries included:

- 🧠 `QueueManager` – enqueue, bulk enqueue, repeatable jobs, stats,
  cancellation
- 🧵 `TaskRunner` – strongly typed processors, worker-thread sandboxing, rate
  limiting
- 🌊 `FlowManager` – parent/child job DAGs for multi-step workflows
- 🧰 `TaskUtils` – ergonomic helpers for common scheduling patterns
- 📈 `QueueMetrics` – periodic sampling hook for custom monitoring/exporters

## Quick Start

```ts
import { TaskUtils } from "@repo/tasks";

await TaskUtils.scheduleTask("io", "send-forgot-password-email", {
  userId: "user_123",
  resetId: "reset_456",
});
```

### Repeatable / Cron Jobs

```ts
await TaskUtils.scheduleRepeatableTask({
  queueName: "maintenance",
  taskType: "send-weekly-report",
  data: { report: "billing" },
  repeat: { cron: "0 8 * * MON" },
});
```

### Fan-out (bulk enqueue)

```ts
await QueueManager.enqueueBulk(
  "io",
  customers.map((customer) => ({
    taskType: "send-invoice-email",
    data: { customerId: customer.id, invoiceId },
  })),
);
```

### Multi-Queue Worker Layout

Split I/O-heavy and CPU-heavy work so PDFs never block emails:

```ts
const runners = [
  {
    queueName: process.env.IO_QUEUE_NAME || "io",
    name: "io-runner",
    concurrency: 50,
    useWorkerThreads: false,
    processors: ioProcessors,
  },
  {
    queueName: process.env.CPU_QUEUE || "cpu",
    name: "cpu-runner",
    concurrency: 2,
    useWorkerThreads: true,
    processors: cpuProcessors,
  },
];

for (const config of runners) {
  const runner = new TaskRunner(config);
  runner.setProcessors(config.processors);
  runner.setHooks(sharedHooks);
  await runner.start();
}
```

### Flows / DAGs

```ts
import { FlowManager } from "@repo/tasks";

await FlowManager.addFlow({
  queueName: "cpu",
  taskType: "render-invoice",
  data: { invoiceId },
  children: [
    {
      queueName: "io",
      taskType: "email-invoice",
      data: { invoiceId },
    },
  ],
});
```

### Metrics Sampling

```ts
import { QueueMetrics } from "@repo/tasks";

const metrics = new QueueMetrics({
  queueNames: ["io", "cpu"],
  intervalMs: 15_000,
  onSample: (snapshots) => {
    snapshots.forEach((snapshot) => {
      console.info(`[metrics] ${snapshot.queueName}`, snapshot);
    });
  },
});

metrics.start();
```

Call `metrics.stop()` during shutdown to clear timers.

## Typing Custom Tasks

Augment `TaskDefinitions` to describe payloads centrally:

```ts
declare module "@repo/tasks" {
  interface TaskDefinitions {
    "send-forgot-password-email": { userId: string; resetId: string };
  }
}
```

Now processors and schedulers receive typed payloads automatically.

## Configuration

`@repo/tasks` ships with a configurable runtime container exposed via `TaskConfig`.
Call `TaskConfig.set(...)` once during service boot to override the default Redis
connection, job options, or logger.

```ts
import { TaskConfig } from "@repo/tasks";
import pino from "pino";

TaskConfig.set({
  connection: {
    host: process.env.REDIS_HOST!,
    port: Number(process.env.REDIS_PORT ?? 6380),
    tls: {},
  },
  defaultJobOptions: {
    attempts: 5,
    removeOnComplete: 500,
  },
  logger: pino({ level: process.env.LOG_LEVEL ?? "info" }),
});
```

### Scoped overrides for tests

Use `TaskConfig.runWith()` to apply temporary overrides without leaking state
between test suites:

```ts
await TaskConfig.runWith(
  { defaultJobOptions: { attempts: 1, removeOnFail: true } },
  async () => {
    // execute test logic with the overridden settings
  },
);
```

Behind the scenes, `TaskConfig.runWith` snapshots the previous configuration and
restores it automatically, so no manual cleanup is required.

### Logging defaults

If no logger is supplied, `TaskConfig` falls back to `console`. Plugging in a
structured logger (Pino, Winston, etc.) is recommended for production services.

## Useful Environment Variables

| Variable                 | Description                                             | Default |
| ------------------------ | ------------------------------------------------------- | ------- |
| `IO_QUEUE_NAME`          | Queue for non-blocking tasks                            | `io`    |
| `CPU_QUEUE_NAME`         | Queue for CPU-heavy tasks                               | `cpu`   |
| `IO_RUNNER_CONCURRENCY`  | Parallel jobs for I/O runner                            | `25`    |
| `CPU_RUNNER_CONCURRENCY` | Parallel jobs for CPU runner                            | `2`     |
| `TASK_AUTO_DEDUP`        | Enable automatic deduplication (hash of type + payload) | `false` |

### Deduplication nuances

Automatic deduplication derives the BullMQ `jobId` by hashing the JSON string of
`taskType` + `data`. To get predictable hashing, build payload objects in a
deterministic way (avoid spreading objects with uncontrolled key ordering).

## Testing

Run the task package tests:

```bash
bun run --filter @repo/tasks test
```
