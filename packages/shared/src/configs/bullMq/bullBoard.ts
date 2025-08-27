import { createBullBoard } from "@bull-board/api";
import { HonoAdapter } from "@bull-board/hono";
import { serveStatic } from "hono/bun";

export const serverAdapter = new HonoAdapter(serveStatic({ root: "./" }));
serverAdapter.setBasePath("/admin/queues");

const { addQueue } = createBullBoard({
  queues: [],
  serverAdapter,
});

export { addQueue };
