import { loadConfig } from "@repo/utils/env/loadConfig";

// Load environment configs
loadConfig(__dirname, "../../.."); // Load shared .env
loadConfig(__dirname, "../.."); // Load worker/.env last

import { TaskRunner, manageQueueProcessor } from "@repo/tasks";

async function startRunner() {
  try {
    console.log('Starting Runner...');

    // Create single runner for main queue
    const runner = new TaskRunner({
      queueName: 'main',
      concurrency: parseInt(process.env.RUNNER_CONCURRENCY || '5'),
      name: 'sample-runner',
    });

    // Set up task hooks
    runner.setHooks({
      onStart: (taskType: string) => {
        console.log(`Processing task: ${taskType}`);
      },
      onComplete: (taskType: string) => {
        console.log(`Completed task: ${taskType}`);
      },
      onFailed: (taskType: string, error: Error) => {
        console.error(`Failed task: ${taskType} - ${error.message}`);
      }
    });

    // Start the runner
    await runner.start();
    console.log('Runner started successfully');

    // Graceful shutdown
    const shutdown = async () => {
      console.log('Shutting down runner...');
      await runner.shutdown();
      await manageQueueProcessor.closeAll();
      console.log('Runner shut down');
      process.exit(0);
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
    process.on('SIGUSR2', shutdown); // nodemon restart

  } catch (error) {
    console.error('Failed to start runner:', error);
    process.exit(1);
  }
}

startRunner();