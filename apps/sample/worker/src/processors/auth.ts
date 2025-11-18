import type { ProcessorMap } from "@repo/tasks";
import { generateTotpProcessor } from "@repo/auth";

export const authProcessors: ProcessorMap = {
  "generate-totp": async (data, _job) => {
    const { email, config, qrCodeOptions } = data;
    return generateTotpProcessor(email, config, qrCodeOptions);
  },
};
