import { renderEmailTemplateProcessor, sendEmail } from "@repo/emails";
import speakeasy from "speakeasy";
import { EmailOtp } from "../../models/emailOtp";

/**
 * Send OTP email using MongoDB _id reference
 * @param emailOtpId - MongoDB _id of the EmailOtp document
 */
export const sendOtpEmailProcessor = async (
  emailOtpId: string,
): Promise<void> => {
  const emailOtpRecord = await EmailOtp.findById(emailOtpId);

  if (!emailOtpRecord) {
    throw new Error("OTP record not found or expired");
  }

  const { email, secret } = emailOtpRecord;

  if (!email || !secret) {
    throw new Error("Email or OTP secret not found in record");
  }

  // Generate the OTP code using the secret
  const otpCode = speakeasy.totp({
    secret: secret,
    encoding: "base32",
    step: 600,
  });

  const emailSubject = "Ihr OTP-Code";

  const { html, text } = await renderEmailTemplateProcessor("otp", {
    salutation: `Hallo`,
    body: {
      otp: otpCode,
    },
    signoff: "Ihr Systemica Team",
    footer: "Systemica - Systemisch Erleben",
  });

  await sendEmail({
    to: email,
    subject: emailSubject,
    html,
    text,
  });

  await EmailOtp.findByIdAndDelete(emailOtpId);
};
