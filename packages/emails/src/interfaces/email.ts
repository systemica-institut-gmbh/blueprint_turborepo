export interface emailMessage {
  [key: string]: string;
}

export interface baseData {
  emailSubject: string;
}

export interface greetingsData {
  recipientGreetingName: string;
}

// Define the type for template
export interface smtpTemplate {
  contentFileName: string;
  baseData: baseData;
  greetingsData: greetingsData;
  contentData: emailMessage;
}
