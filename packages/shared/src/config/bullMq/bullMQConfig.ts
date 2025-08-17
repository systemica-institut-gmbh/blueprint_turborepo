import { type ConnectionOptions, Job, Queue, Worker } from "bullmq";
import { initRedisClient } from "../../db/redisConfig";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";
import { addQueue } from "./bullBoardConfig";

const redis = initRedisClient();
export let bullMQ: BullMQ;

/**
 * Bull MQ class to handle all workers
 */
export class BullMQ {
  private workers: Record<string, Worker> = {};
  private queues: Record<string, Queue> = {};
  public defaultOptions;

  constructor() {
    if (bullMQ) throw new Error("Instance already exists");
    this.defaultOptions = {
      attempts: parseInt(process.env.RETRY_ATTEMPTS!) || 3,
      backoff: {
        type: process.env.RETRY_TYPE || "exponential",
        delay: parseInt(process.env.RETRY_DELAY!) || 5000,
      },
    };
  }

  /**
   * Get registered worker
   * @param name
   * @returns
   */
  getWorker(name: string) {
    return this.workers[name];
  }

  /**
   * Get queue by name
   * @param name - Name of the queue
   * @returns Queue instance
   */
  getQueue(name: string): Queue {
    if (this.queues[name]) {
      return this.queues[name];
    }

    const queue = new Queue(name, { connection: redis });
    this.queues[name] = queue;

    const queueAdapter = new BullMQAdapter(queue);
    addQueue(queueAdapter);

    return queue;
  }

  /**
   * Create worker
   * @param {string} name Worker name
   * @param {(jobName: string, data: T) => void} callback A callback function
   */
  createWorker<T extends object>(
    name: string,
    callback: (jobName: any, data: T) => Promise<void>,
    options?: ConnectionOptions
  ) {
    if (this.workers[name]) throw new Error(`Worker ${name} already exists`);
    const worker = new Worker(
      name,
      async (job: Job) => {
        await callback(job.name, job.data);
      },
      { connection: redis, ...options }
    );

    this.workers[name] = worker;
  }

  /**
   * remove job
   * @param {string} name - Queue name.
   * @param {string} jobId - job ID to be removed.
   * @returns {Promise<void>}
   */
  removeJob = async (name: string, jobId: string): Promise<void> => {
    const queue = this.getQueue(name);
    const removed = await queue.remove(jobId);
    console.info(`Job removed: ${jobId}, ${removed}`);
  };

  /**
   * remove all repeatable job present in queue
   * @param name - Queue name
   */
  removeRepeatableJobs = async (name: string) => {
    const queue = this.getQueue(name);
    const jobs = await queue.getJobSchedulers();
    jobs.forEach((job) => {
      queue.removeJobScheduler(job.key);
    });
  };

  /**
   * Schedule an event with a delay.
   * @param {string} queueName - Queue name.
   * @param {string} jobName - Job name.
   * @param {string} jobId - Job ID.
   * @param {number} delay - Delay in milliseconds.
   * @param {T} params - Additional parameters to pass to the queue.
   * @returns {Promise<void>}
   */
  createScheduledJob = async <T>(
    queueName: string,
    jobName: string,
    jobId: string,
    delay: number,
    params: T
  ): Promise<void> => {
    const queue = this.getQueue(queueName);
    await queue.add(
      jobName,
      {
        ...params,
      },
      {
        ...this.defaultOptions,
        delay,
        jobId,
      }
    );
  };

  /**
   * Cycle driven generic function.
   * @param {string} queueName - Queue name.
   * @param {string} jobName - Job name.
   * @param {string} jobId - Job ID.
   * @param {number} repeatEvery - Repeat interval in milliseconds.
   * @param {T} params - Additional parameters to pass to the queue.
   * @param {string} pattern - Cron pattern
   * @returns {Promise<void>}
   */
  createCyclicJob = async <T>(
    queueName: string,
    jobName: string,
    jobId: string,
    params: T,
    repeatEvery?: number,
    repeatOptions?: { limit?: number },
    pattern?: string
  ): Promise<void> => {
    try {
      const queue = this.getQueue(queueName);
      const repeat = pattern
        ? { pattern }
        : { every: repeatEvery, ...repeatOptions };
      await queue.add(
        jobName,
        {
          ...params,
        },
        {
          ...this.defaultOptions,
          repeat,
          jobId,
        }
      );
    } catch (error) {
      console.error(`Error is creating cyclic job: ${error}`);
    }
  };

  /**
   * Fetch all the queue from redis and add that into bull-board
   */
  fetchQueuesFromRedis = async () => {
    const queueKeys = await redis.keys("bull:*"); // Fetch all Bull queues
    const queueNames = queueKeys
      .map((key) => key.split(":")[1])
      .filter((name): name is string => typeof name === "string" && !!name);

    queueNames.forEach((name) => {
      if (!this.queues[name]) {
        const queue = new Queue(name, { connection: redis });
        this.queues[name] = queue;
        addQueue(new BullMQAdapter(queue));
      }
    });
  };
}

export const initBullMQ = () => {
  bullMQ = new BullMQ();
  return bullMQ;
};
