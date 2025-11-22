// packages/tasks/src/bullboard.ts

import { createBullBoard } from "@bull-board/api";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";
import { HonoAdapter } from "@bull-board/hono";
import { serveStatic } from "@hono/node-server/serve-static";
import { manageQueueProcessor } from "./processors/manageQueue";
import type { Hono } from "hono";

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
    console.log("Bull Board monitoring disabled in production");
    return;
  }

  try {
    // Create server adapter with correct serveStatic import
    const serverAdapter = new HonoAdapter(serveStatic);

    // Get queue adapters
    const queueAdapters = queueNames.map((queueName) => {
      const queue = manageQueueProcessor.getQueue(queueName);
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

    console.log(`Bull Board monitoring available at: ${basePath}`);
    console.log(`Monitoring queues: ${queueNames.join(", ")}`);
  } catch (error) {
    console.error("Failed to setup Bull Board monitoring:", error);
  }
}
