import { renderEmailTemplateProcessor, sendEmail } from "@repo/emails";
import { User } from "@repo/users";

export const sendResetPasswordEmailProcessor = async (
  userId: string,
): Promise<void> => {
  const user = await User.findOne({ _id: userId });

  if (!user) {
    throw new Error("User not found");
  }

  const emailSubject = "Passwort zurücksetzen";
  const greetingName =
    user?.firstName && user?.lastName
      ? `${user.firstName} ${user.lastName}`
      : "";

  const { html, text } = await renderEmailTemplateProcessor("passwordReset", {
    salutation: greetingName ? `Hallo ${greetingName}` : "Hallo",
    body: {},
    signoff: "Ihr Systemica Team",
    footer: "Systemica - Systemisch Erleben",
  });

  await sendEmail({
    to: user.email,
    subject: emailSubject,
    html,
    text,
  });
};
