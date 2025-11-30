import type { ProcessorMap } from "@repo/tasks";
import {
  generateTotpProcessor,
  sendForgotPasswordEmailProcessor,
  sendResetPasswordEmailProcessor,
  sendOtpEmailProcessor,
} from "@repo/auth";

export const authProcessors: ProcessorMap = {
  "generate-totp": async (data, _job) => {
    const { email, config, qrCodeOptions } = data;
    return generateTotpProcessor(email, config, qrCodeOptions);
  },
  "send-forgot-password-email": async (data, _job) => {
    const { userId } = data;
    return sendForgotPasswordEmailProcessor(userId);
  },
  "send-reset-password-email": async (data, _job) => {
    const { userId } = data;
    return sendResetPasswordEmailProcessor(userId);
  },
  "send-otp-email": async (data, _job) => {
    const { emailOtpId } = data;
    return sendOtpEmailProcessor(emailOtpId);
  },
};
