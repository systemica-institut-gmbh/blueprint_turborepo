import { renderEmailTemplateProcessor, sendEmail } from "@repo/emails";
import { User } from "@repo/users";
import { ResetPassword } from "../../models/resetPassword";

export const sendForgotPasswordEmailProcessor = async (
  userId: string,
): Promise<void> => {

  const user = await User.findOne({ _id: userId });

  if (!user) {
    throw new Error("User not found");
  }

  const resetPassword = await ResetPassword.findOne({ user: userId });

  const emailSubject = "Passwort vergessen";
  const greetingName =
    user?.firstName && user?.lastName
      ? `${user.firstName} ${user.lastName}`
      : "";

  const resetLink = `${
    process.env.LIVE_LINK || ""
  }auth/recovery/password/${resetPassword?._id}`;

  const salutation = greetingName ? `Hallo ${greetingName}` : "Hallo";

  const { html, text } = await renderEmailTemplateProcessor("forgotPassword", {
    salutation,
    body: {
      link: resetLink,
    },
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
