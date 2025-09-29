import {
  addConfig,
  setConfig,
  updateConfig,
} from "../../../../../packages/configs/src/email";

addConfig("backend");

updateConfig("backend", {
  templateFolderPath: "templates",
});

setConfig("backend");
