export {
  createTransport,
  verifyTransporter,
} from "./processors/createTransporter";
export { sendEmailProcessor } from "./processors/sendEmail";
export { renderEmailTemplateProcessor } from "./processors/renderEmailTemplate";
export { getEmailConfig, getThemeCssVariables } from "./configs/email";
export { sendEmail } from "./services/sendEmail";
