import {
  addConfig,
  setConfig,
  updateConfig,
} from "@repo/shared/config/email/emailConfig";

addConfig("backend");

updateConfig("backend", {
  templateFolderPath: "templates",
});

setConfig("backend");
