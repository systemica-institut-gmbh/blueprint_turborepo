import { loadConfig } from "@repo/utils";

// Load environment configs
loadConfig(__dirname, "../../.."); // Load shared .env
loadConfig(__dirname, "../.."); // Load worker/.env last

import {
  TaskRunner,
  QueueManager,
  type ProcessorMap,
  type TaskHooks,
  type RunnerOptions,
} from "@repo/tasks";
import { authProcessors } from "./processors/auth";
import { cpuProcessors } from "./processors/cpu";

interface RunnerConfig {
  name: string;
  queueName: string;
  concurrency: number;
  useWorkerThreads?: boolean;
  limiter?: RunnerOptions["limiter"];
  processors: ProcessorMap;
}

const sharedHooks: TaskHooks = {
  onStart: (taskType: string) => {
    console.log(`Processing task: ${taskType}`);
  },
  onComplete: (taskType: string) => {
    console.log(`Completed task: ${taskType}`);
  },
  onFailed: (taskType: string, error: Error) => {
    console.error(`Failed task: ${taskType} - ${error.message}`);
  },
};

const runnerConfigs: RunnerConfig[] = [
  {
    name: process.env.IO_RUNNER_NAME || "sample-io-runner",
    queueName: process.env.IO_QUEUE_NAME || "io",
    concurrency: parseInt(process.env.IO_RUNNER_CONCURRENCY || "25", 10),
    useWorkerThreads: false,
    processors: authProcessors,
  },
];

if (Object.keys(cpuProcessors).length > 0) {
  runnerConfigs.push({
    name: process.env.CPU_RUNNER_NAME || "sample-cpu-runner",
    queueName: process.env.CPU_QUEUE_NAME || "cpu",
    concurrency: parseInt(process.env.CPU_RUNNER_CONCURRENCY || "2", 10),
    useWorkerThreads: true,
    processors: cpuProcessors,
  });
}

const activeRunners: TaskRunner[] = [];

async function startRunners() {
  try {
    console.log("Starting task runners...");

    for (const config of runnerConfigs) {
      if (!Object.keys(config.processors).length) {
        console.warn(
          `Skipping runner "${config.name}" – no processors registered.`,
        );
        continue;
      }

      const runner = new TaskRunner({
        queueName: config.queueName,
        concurrency: config.concurrency,
        name: config.name,
        useWorkerThreads: config.useWorkerThreads,
        limiter: config.limiter,
      });

      runner.setProcessors(config.processors);
      runner.setHooks(sharedHooks);

      await runner.start();
      console.log(`Runner "${config.name}" started`);
      activeRunners.push(runner);
    }

    const shutdown = async () => {
      console.log("Shutting down runners...");
      await Promise.all(activeRunners.map((runner) => runner.shutdown()));
      await QueueManager.closeAll();
      console.log("Runners shut down");
      process.exit(0);
    };

    process.on("SIGTERM", shutdown);
    process.on("SIGINT", shutdown);
    process.on("SIGUSR2", shutdown); // nodemon restart
  } catch (error) {
    console.error("Failed to start runners:", error);
    process.exit(1);
  }
}

startRunners();
