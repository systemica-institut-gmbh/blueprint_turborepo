import { addConfig, setConfig, updateConfig } from "@repo/shared/configs/email";

addConfig("backend");

updateConfig("backend", {
  templateFolderPath: "templates",
});

setConfig("backend");
