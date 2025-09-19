import { addConfig, setConfig, updateConfig } from "@repo/emails/configs";

addConfig("backend");

updateConfig("backend", {
  templateFolderPath: "templates",
});

setConfig("backend");
