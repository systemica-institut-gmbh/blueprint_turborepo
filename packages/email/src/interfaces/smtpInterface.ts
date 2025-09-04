// export interface SmtpTemplate {
//   contentFileName: string;
//   baseData?: Record<string, any>;
//   greetingsData?: Record<string, any>;
//   contentData?: Record<string, any>;
// }
export interface EmailMessage {
  [key: string]: string;
}

export interface BaseData {
  emailSubject: string;
}

export interface GreetingsData {
  recipientGreetingName: string;
}

// Define the type for template
export interface SmtpTemplate {
  contentFileName: string;
  baseData: BaseData;
  greetingsData: GreetingsData;
  contentData: EmailMessage;
}
