import { addConfig, setConfig, updateConfig } from "@repo/email/configs";

addConfig("backend");

updateConfig("backend", {
  templateFolderPath: "templates",
});

setConfig("backend");
