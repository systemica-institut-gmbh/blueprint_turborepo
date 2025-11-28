import { QueueManager } from "./queue";
import type {
  QueueMetricsConfig,
  QueueStatsSnapshot,
} from "../interfaces/task";

export class QueueMetrics {
  private timer?: ReturnType<typeof setInterval>;
  private stopped = false;

  constructor(private readonly config: QueueMetricsConfig) {
    if (!config.queueNames.length) {
      throw new Error("QueueMetrics requires at least one queue name");
    }
  }

  start(): void {
    if (this.timer) return;
    const interval = this.config.intervalMs ?? 10_000;
    void this.sampleOnce();
    this.timer = setInterval(() => {
      void this.sampleOnce();
    }, interval);
  }

  async sampleOnce(): Promise<void> {
    if (this.stopped) return;
    try {
      const stats = (await Promise.all(
        this.config.queueNames.map((name) => QueueManager.getQueueStats(name)),
      )) as QueueStatsSnapshot[];
      this.config.onSample(stats);
    } catch (error) {
      this.config.onError?.(error);
    }
  }

  stop(): void {
    this.stopped = true;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
  }
}
