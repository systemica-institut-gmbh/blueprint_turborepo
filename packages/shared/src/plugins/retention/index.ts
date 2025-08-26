import mongoose, { Schema } from "mongoose";
import { workerNames } from "../../constants/workerNames";
import { bullMQ } from "../../configs/bullMQ/bullMQ";
import type { PluginOptions } from "../../interfaces/retention";
import type { User } from "@repo/users/models/user";
import { generateJobId } from "../../utils/worker/generateJobId";

const { dataRetention } = workerNames;

const emailSchedules: {
  day: number;
  subject: string;
  templateName: string;
  contentVariables?: Record<string, any>;
}[] = [
  {
    day: 0,
    subject: "Your data will be deleted within 30 days",
    templateName: "deletionDay0",
  },
  {
    day: 7,
    subject: "Your data will be deleted within 23 days",
    templateName: "deletionDay7",
  },
  {
    day: 29,
    subject: "Your data will be deleted within 1 day",
    templateName: "deletionDay29",
  },
];

const getRecipientInfo = async (id: string) => {
  const user = await mongoose.model<User>("User").findById(id).lean();
  if (!user) return null;
  const name = `${user.firstName} ${user.lastName}`;
  return {
    email: user?.email,
    name,
  };
};

export function applyDataRetentionPlugin(
  schema: Schema,
  options: PluginOptions
) {
  const retentionDays = options.retentionDays ?? 30;

  schema.post("find", async function (docs, next) {
    const options = this.getOptions();
    const { withArchive } = options as { withArchive?: boolean };

    if (!withArchive) {
      const filteredDocs = docs?.filter(
        (doc: Document & { isArchived: boolean }) => !doc?.isArchived
      );

      docs = filteredDocs;
    }

    next();
  });

  // attach these fields to the schema model
  schema.add({
    isArchived: { type: Boolean, default: false },
    archivedAt: { type: Date, default: null },
    deleteAt: { type: Date, default: null },
  });

  // attach cascadeDelete as static method
  if (options.cascadeDelete)
    schema.statics.cascadeDeleteCallback = options.cascadeDelete;

  // soft deletion method call from api level
  schema.methods.softDelete = async function () {
    if (this.isArchived) return; // already deleted

    this.isArchived = true;
    await this.save();

    // Schedule all future notifications and deletion at once
    await this.initiateDataRetentionProcess();
  };

  // restore method call from api level (if user wants to undo deletion)
  schema.methods.restore = async function () {
    const queue = bullMQ.getQueue(dataRetention.name);

    // Filter and sort email schedule (we will send email if the notification day is less than retention day)
    const validSchedules = (options.emailSchedules || emailSchedules)
      .filter((s: { day: number }) => s.day < retentionDays)
      .sort((a: { day: number }, b: { day: number }) => a.day - b.day);

    const jobIds = validSchedules.map((schedule) => {
      return `${this._id?.toString()}-${schedule.day}`;
    });
    jobIds.push(`${this._id?.toString()}-delete`);
    if (options.cascadeDelete)
      jobIds.push(`${this._id?.toString()}-cascadeDelete`);

    for (const jobId of jobIds) {
      const job = await queue.getJob(jobId);
      if (job) await job.remove();
    }

    this.isArchived = false;
    this.archivedAt = null;
    this.deleteAt = null;

    await this.save();
  };

  // initiate data retention process (schedule all future notifications and deletion at once)
  schema.methods.initiateDataRetentionProcess = async function () {
    const currentDate = new Date();
    this.archivedAt = currentDate;
    this.deleteAt = new Date(
      currentDate.getTime() + retentionDays * 24 * 60 * 60 * 1000
    );

    if (!this.isArchived || !this.archivedAt) return;

    const userId = this.user || this._id;

    const queue = bullMQ.getQueue(dataRetention.name);
    const recipient = options.getRecipientInfo
      ? await options.getRecipientInfo(options?.getRecipientInfoParams)
      : await getRecipientInfo(userId);
    if (!recipient?.email) return;

    // Filter and sort email schedule (we will send email if the notification day is less than retention day)
    const validSchedules = (options.emailSchedules || emailSchedules)
      .filter((s: { day: number }) => s.day < retentionDays)
      .sort((a: { day: number }, b: { day: number }) => a.day - b.day);

    for (const schedule of validSchedules) {
      const notifyDate = new Date(this.archivedAt);
      notifyDate.setDate(notifyDate.getDate() + schedule.day);

      const delay = notifyDate.getTime() - currentDate.getTime();
      if (delay < 0) continue;

      const emailPayload = {
        template: {
          contentFileName: schedule.templateName,
          greetingsData: {
            recipientGreetingName: recipient.name,
          },
          baseData: { emailSubject: schedule.subject },
          contentData: {
            daysRemaining: retentionDays - schedule.day,
            archivedAt: this.archivedAt.toISOString(),
            ...schedule?.contentVariables,
          },
        },
        emailParams: {
          to: recipient.email,
          subject: schedule.subject,
        },
      };

      await queue.add(dataRetention.jobs.sendRetentionEmail, emailPayload, {
        delay,
        jobId: generateJobId(
          dataRetention.name,
          dataRetention.jobs.sendRetentionEmail,
          `${this._id?.toString()}-${schedule.day}`
        ),
      });
    }

    await this.save();

    // Schedule deletion
    await queue.add(
      dataRetention.jobs.delete,
      {
        // @ts-ignore
        schemaName: this.constructor.modelName,
        documentId: this._id,
      },
      {
        delay: this.deleteAt.getTime() - currentDate.getTime(),
        jobId: generateJobId(
          dataRetention.name,
          dataRetention.jobs.delete,
          `${this._id?.toString()}-delete`
        ),
      }
    );

    // Schedule cascade deletion
    if (options.cascadeDelete) {
      await queue.add(
        dataRetention.jobs.cascadeDelete,
        {
          // @ts-ignore
          schemaName: this.constructor.modelName,
          documentId: this._id,
        },
        {
          delay: this.deleteAt.getTime() - currentDate.getTime(),
          jobId: generateJobId(
            dataRetention.name,
            dataRetention.jobs.cascadeDelete,
            `${this._id?.toString()}-cascadeDelete`
          ),
        }
      );
    }
  };
}
