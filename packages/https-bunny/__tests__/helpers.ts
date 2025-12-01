import { loadConfig } from "@repo/utils";
import { resolveEnvBunnyConfig } from "../src/configs/bunny";
import { createBunnyApi } from "../src";

// Load environment configuration from .env file
loadConfig(__dirname);
resolveEnvBunnyConfig();

export const createTestBlob = () => {
  const text = "This is the first line\nThis is the second line";
  const blob = new Blob([text], { type: "text/plain" });
  return blob;
};

export const getTestApi = () => createBunnyApi();

export const EXPECTED_TEXT = "This is the first line\nThis is the second line";
