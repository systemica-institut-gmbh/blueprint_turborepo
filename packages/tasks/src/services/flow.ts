import { FlowProducer } from "bullmq";
import type { FlowJob } from "bullmq";
import { TaskConfig } from "../configs/task";
import { QueueManager } from "./queue";
import type { TaskOptions } from "../interfaces/task";
import type { TaskName, TaskPayload } from "../types/task";

export interface FlowJobNode<TName extends TaskName = TaskName> {
  queueName: string;
  taskType: TName;
  data: TaskPayload<TName>;
  options?: TaskOptions;
  children?: FlowJobNode[];
}

export class FlowManager {
  private static producer: FlowProducer | null = null;

  private static getProducer(): FlowProducer {
    if (!this.producer) {
      this.producer = new FlowProducer({
        connection: TaskConfig.get().connection,
      });
    }
    return this.producer;
  }

  static async addFlow<TName extends TaskName = TaskName>(
    root: FlowJobNode<TName>,
  ) {
    return this.getProducer().add(this.transformNode(root));
  }

  static async close(): Promise<void> {
    if (this.producer) {
      await this.producer.close();
      this.producer = null;
    }
  }

  private static transformNode(node: FlowJobNode): FlowJob {
    const { queueName, taskType, data, options, children } = node;
    return {
      name: taskType,
      queueName,
      data,
      opts: QueueManager.resolveJobOptions(taskType, data, options),
      children: children?.map((child) => this.transformNode(child)),
    };
  }
}
