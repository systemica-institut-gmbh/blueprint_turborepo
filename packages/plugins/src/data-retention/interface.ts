export interface IDataRetentionFields {
  isArchived: boolean;
  archivedAt: Date | null;
  deleteAt: Date | null;
}

export interface IDataRetentionMethods {
  softDelete(): Promise<void>;
  restore(): Promise<void>;
}

export interface IDeletionOptions {
  schemaName: string;
  documentId: string;
}

export interface ICascadeDeletionOptions extends IDeletionOptions {}

export interface IGetRecipientFn {
  (params: any): Promise<{ email: string; name?: string } | null>;
}

export interface EmailSchedule {
  day: number;
  subject: string;
  templateName: string;
  contentVariables?: Record<string, any>;
}

export interface PluginOptions {
  retentionDays?: number;
  emailSchedules?: EmailSchedule[];
  getRecipientInfoParams?: any;
  getRecipientInfo?: IGetRecipientFn;
  cascadeDelete?: (id: string) => Promise<void>;
}

export interface IRetentionNotificationData {
  template: {
    contentFileName: string;
    greetingsData: { recipientGreetingName: string };
    baseData: { emailSubject: string };
    contentData: Record<string, any>;
  };
  emailParams: {
    to: string;
    subject: string;
  };
}
