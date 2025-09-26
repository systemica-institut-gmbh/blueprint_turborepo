import path from "path";
import { afterAll, setDefaultTimeout } from "bun:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { loadConfig } from "@repo/utils";
import { deleteFolder } from "../src/processors/deleteFolder";
import { getBunnyApi as bunnyApi } from "../src/configs/bunny";
import fs from "fs";
import dotenv from "dotenv";
import dotenvExpand from "dotenv-expand";

export const BUNNY_TEST_ROOT_DIR = "__tests__";
export const TMP_DOWNLOAD_DIR = path.join(__dirname, "tmp-download");
export const SAMPLE_PDF_PATH = path.join(__dirname, "sample-local-pdf.pdf");
export let BUNNY_READY = false;

let mongo: MongoMemoryServer | null = null;

export async function setupEnvAndDb() {
  // Load env from packages/file-storage/__tests__/.env.<env>
  loadConfig(path.join(__dirname));
  // Fallback: load __tests__/.env if present (Bun sets NODE_ENV=test)
  const plainEnvPath = path.join(__dirname, ".env");
  if (fs.existsSync(plainEnvPath)) {
    const cfg = dotenv.config({ path: plainEnvPath });
    dotenvExpand.expand(cfg);
  }

  // Ensure local tmp download directory exists
  try {
    if (!fs.existsSync(TMP_DOWNLOAD_DIR)) {
      fs.mkdirSync(TMP_DOWNLOAD_DIR, { recursive: true });
    }
  } catch {
    // ignore
  }

  // Validate Bunny required env
  const required = [
    "BUNNY_STORAGE_ZONE_NAME",
    "BUNNY_STORAGE_ACCESS_TOKEN",
    "BUNNY_PULL_ZONE_URL",
  ];
  BUNNY_READY = required.every((k) => !!process.env[k]);
  if (!BUNNY_READY) {
    console.warn(
      "Bunny env not fully set; Bunny-backed tests will be skipped.",
    );
  }

  // Guard writes to Bunny to only under __tests__/
  if (BUNNY_READY) {
    const apiForGuard = bunnyApi();
    apiForGuard.interceptors.request.use((config) => {
      const method = String(config.method || "").toLowerCase();
      if (method === "put" || method === "delete") {
        const urlPath = String(config.url || "").replace(/^\/+/, "");
        if (
          urlPath !== BUNNY_TEST_ROOT_DIR &&
          !urlPath.startsWith(`${BUNNY_TEST_ROOT_DIR}/`)
        ) {
          throw new Error(
            `Tests must only write under ${BUNNY_TEST_ROOT_DIR}/. Got: ${config.url}`,
          );
        }
      }
      return config;
    });
  }

  // Start in-memory MongoDB
  if (!mongo) {
    mongo = await MongoMemoryServer.create();
    const uri = mongo.getUri();
    await mongoose.connect(uri);
  }
}

export async function ensureDbConnected() {
  if (mongoose.connection.readyState !== 1) {
    await setupEnvAndDb();
  }
}
setDefaultTimeout(20000);
await setupEnvAndDb();
if (BUNNY_READY) {
  await deleteFolder(BUNNY_TEST_ROOT_DIR);
}

afterAll(async () => {
  // Clean remote test namespace after tests
  if (BUNNY_READY) {
    await deleteFolder(BUNNY_TEST_ROOT_DIR);
  }
  // Keep local tmp downloads for inspection
  if (mongo) {
    await mongoose.disconnect();
    await mongo.stop();
    mongo = null;
  }
});
