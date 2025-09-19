import { addConfig, setConfig, updateConfig } from "@repo/emails/configs/config";

addConfig("backend");

updateConfig("backend", {
  templateFolderPath: "templates",
});

setConfig("backend");
