export const TEST_EMAIL_CONFIG = {
  // SMTP Configuration
  smtp: {
    host: "stalwart.rrfo.de",
    port: 465,
    user: "email-configuration@psyomat.de",
    password: "LBi@Jue9_8-NjFvexmuJ@PpBR",
  },

  // Sender Configuration
  sender: {
    from: "email-configuration@psyomat.de",
    alias: "Project Team",
  },

  // Recipient Configuration
  recipient: {
    to: "test-9xd0cxq61@srv1.mail-tester.com",
    cc: "test-9xd0cxq61@srv1.mail-tester.com",
    bcc: "test-9xd0cxq61@srv1.mail-tester.com",
  },
} as const;
