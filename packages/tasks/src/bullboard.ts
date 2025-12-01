import { createBullBoard } from "@bull-board/api";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";
import { HonoAdapter } from "@bull-board/hono";
import { serveStatic } from "hono/bun";
import { QueueManager } from "./services/queue";
import { TaskConfig } from "./configs/task";
import type { Hono } from "@repo/hono";

/**
 * Setup Bull Board monitoring for queues - Simple and correct way
 */
export function setupBullBoardMonitoring(
  app: Hono<any>,
  options: {
    queueNames: string[];
    basePath?: string;
    routePrefix?: string;
    enableInProduction?: boolean;
  },
): void {
  const {
    queueNames,
    basePath = "/admin/queues",
    routePrefix = "/api",
    enableInProduction = false,
  } = options;

  // Skip setup in production unless explicitly enabled
  if (process.env.NODE_ENV === "production" && !enableInProduction) {
    TaskConfig.getLogger().info("Bull Board monitoring disabled in production");
    return;
  }

  try {
    // Create server adapter with correct serveStatic import
    const serverAdapter = new HonoAdapter(serveStatic);

    // Get queue adapters
    const queueAdapters = queueNames.map((queueName) => {
      const queue = QueueManager.getQueue(queueName);
      return new BullMQAdapter(queue);
    });

    // Create Bull Board
    createBullBoard({
      queues: queueAdapters,
      serverAdapter,
    });

    // Set base path and mount
    serverAdapter.setBasePath(`${routePrefix}${basePath}`);
    app.route(basePath, serverAdapter.registerPlugin() as any);

    TaskConfig.getLogger().info(
      `Bull Board monitoring available at: ${basePath}`,
    );
    TaskConfig.getLogger().info(`Monitoring queues: ${queueNames.join(", ")}`);
  } catch (error) {
    TaskConfig.getLogger().error(
      "Failed to setup Bull Board monitoring:",
      error,
    );
  }
}
