const email = {
  name: "email",
  jobs: {
    sendEmail: "SEND_EMAIL",
    sendReminderEmail: "SEND_REMINDER_EMAIL",
    forgotPassword: "FORGOT_PASSWORD",
    resetPassword: "RESET_PASSWORD",
    sendConfirmationOtp: "SEND_CONFIRMATION_OTP",
    sendInvoiceEmail: "SEND_INVOICE_EMAIL",
    sendAccountLockEmail: "SEND_ACCOUNT_LOCK_EMAIL",
  },
};

const cycle = {
  name: "cycle",
  jobs: {
    startTrialCycle: "START_TRIAL_CYCLE",
    terminateTrialCycle: "TERMINATE_TRIAL_CYCLE",
    startPaidCycle: "START_PAID_CYCLE",
    terminatePaidCycle: "TERMINATE_PAID_CYCLE",
    sendCycleInvoice: "SEND_CYCLE_INVOICE",
    paymentReminder: "PAYMENT_REMINDER",
  },
};

const ticket = {
  name: "ticket",
  jobs: {
    newTicket: "NEW_TICKET",
    ticketMailReply: "TICKET_MAIL_REPLY",
    ticketDeskReply: "TICKET_DESK_REPLY",
    ticketKeyRotationFailed: "TICKET_KEY_ROTATION_FAILED",
  },
};

const dataRetention = {
  name: "dataRetention",
  jobs: {
    sendRetentionEmail: "SEND_RETENTION_EMAIL",
    delete: "DELETE",
    cascadeDelete: "CASCADE_DELETE",
  },
};

const rotation = {
  name: "rotation",
  jobs: {
    keyRotation: "KEY_ROTATION",
  },
};

const qonto = {
  name: "qonto",
  jobs: {
    recallTransactions: "RECALL_TRANSACTIONS",
  },
};

const gocardless = {
  name: "gocardless",
  jobs: {
    recallEvents: "RECALL_EVENTS",
  },
};

const bunq = {
  name: "bunq",
  jobs: {
    hotReconcile: "BUNQ_HOT_RECONCILE",
  },
};

const paymentReminder = {
  name: "paymentReminder",
  jobs: {
    remindPaymentReconciliation: "REMIND_PAYMENT_RECONCILIATION",
  },
};

export const workerNames = {
  email,
  cycle,
  ticket,
  rotation,
  dataRetention,
  qonto,
  gocardless,
  bunq,
  paymentReminder,
};
