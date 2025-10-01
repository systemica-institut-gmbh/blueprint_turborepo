import path from "path";
import { afterAll, beforeAll } from "bun:test";
import { loadConfig } from "@repo/utils";
import { getBunnyApi } from "../src/configs/bunny";

export const BUNNY_TEST_ROOT_DIR = "__tests__";
export const TMP_DOWNLOAD_DIR = path.join(__dirname, "tmp-download");
export let BUNNY_READY = false;

beforeAll(async () => {
  // Load environment variables from .env files
  try {
    loadConfig(__dirname); // Load from project root
  } catch (error) {
    console.warn("Failed to load environment config:", error);
  }

  const required = [
    "BUNNY_STORAGE_ZONE_NAME",
    "BUNNY_STORAGE_ACCESS_TOKEN",
    "BUNNY_PULL_ZONE_URL",
  ];
  BUNNY_READY = required.every((k) => !!process.env[k]);
  if (!BUNNY_READY) {
    console.warn("Bunny env not fully set; https-bunny tests will be skipped.");
    return;
  }
  const api = getBunnyApi();
  // Guard writes to Bunny to only under __tests__/
  api.interceptors.request.use((cfg) => {
    const method = String(cfg.method || "").toLowerCase();
    if (method === "put" || method === "delete") {
      const urlPath = String(cfg.url || "").replace(/^\/+/, "");
      if (
        urlPath !== BUNNY_TEST_ROOT_DIR &&
        !urlPath.startsWith(`${BUNNY_TEST_ROOT_DIR}/`)
      ) {
        throw new Error(
          `Tests must only write under ${BUNNY_TEST_ROOT_DIR}/. Got: ${cfg.url}`,
        );
      }
    }
    return cfg;
  });
  // Clean test namespace before running
  await api.delete(BUNNY_TEST_ROOT_DIR).catch(() => {});
});

afterAll(async () => {
  if (!BUNNY_READY) return;
  const api = getBunnyApi();
  // await api.delete(BUNNY_TEST_ROOT_DIR).catch(() => {});
});
