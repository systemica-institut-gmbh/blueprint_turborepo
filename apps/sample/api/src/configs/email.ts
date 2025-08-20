import { addConfig, setConfig, updateConfig } from "@repo/shared/config/email";

addConfig("backend");

updateConfig("backend", {
  templateFolderPath: "templates",
});

setConfig("backend");
