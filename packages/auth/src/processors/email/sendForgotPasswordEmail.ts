import { z } from "zod";
import {
  renderEmailTemplateProcessor,
  sendEmail,
} from "@repo/emails";

const payloadSchema = z.object({
  email: z.string().email("Valid email required"),
  greetingName: z.string().optional(),
  resetLink: z.string().url("Reset link must be a valid URL"),
  subject: z.string().min(1).default("Passwort vergessen"),
  signoff: z.string().min(1).default("Ihr Systemica Team"),
  footer: z.string().min(1).default("Systemica - Systemisch Erleben"),
});

export type ForgotPasswordEmailPayload = z.infer<typeof payloadSchema>;

export const sendForgotPasswordEmailProcessor = async (
  data: unknown,
): Promise<void> => {
  const payload = payloadSchema.parse(data);

  const salutation = payload.greetingName
    ? `Hallo ${payload.greetingName}`
    : "Hallo";

  const { html, text } = await renderEmailTemplateProcessor("forgotPassword", {
    salutation,
    body: {
      link: payload.resetLink,
    },
    signoff: payload.signoff,
    footer: payload.footer,
  });

  await sendEmail({
    to: payload.email,
    subject: payload.subject,
    html,
    text,
  });
};
