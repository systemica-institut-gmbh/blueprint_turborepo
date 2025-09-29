import type { EmailSchedule } from "./interface";

export const DEFAULT_EMAIL_SCHEDULES: EmailSchedule[] = [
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
