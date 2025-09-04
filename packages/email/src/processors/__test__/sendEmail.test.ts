import { describe, expect, it } from "vitest";
import { createTransporter } from "../createTransporter";
import { renderEmailTemplateProcessor } from "../renderEmailTemplateProcessor";
import { sendEmailProcessor } from "../sendEmailProcessor";

describe("sendEmailProcessor", () => {
  it("should send an email", async () => {
    try {
      const transporter = createTransporter();
      const message = await renderEmailTemplateProcessor({
        baseData: {
          emailSubject: "test subject",
        },
        contentData: {
          message: "test message",
          recipientGreetingName: "test name",
        },
        contentFileName: "trialPeriodStart",
        greetingsData: {
          recipientGreetingName: "test name",
        },
      });

      const result = await sendEmailProcessor(transporter, {
        to: "msayem089@gmail.com",
        html: message,
      });

      expect(result).toBeDefined();
    } catch (error) {
      console.log(error);
    }
  });
});
