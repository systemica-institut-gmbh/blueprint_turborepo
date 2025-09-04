import path from "path";
import dotenv from "dotenv";
import { afterAll } from "bun:test";
import fsp from "fs/promises";
import fs from "fs";
import { deleteFolder } from "../src/processors/deleteFolder";
import { bunnyApi } from "../src/configs";

// Load env from __tests__/.env if present (Bun also loads root .env automatically)
dotenv.config({ path: path.join(__dirname, ".env") });

// Fail fast if required Bunny env vars are not set
const required = ["BUNNY_STORAGE_ZONE_NAME", "BUNNY_STORAGE_ACCESS_TOKEN", "BUNNY_PULL_ZONE_URL"];
for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required env var ${key}. Provide real Bunny credentials in __tests__/.env`);
  }
}

// Ensure Bunny storage test namespace is clean before running tests
const TEST_ROOT_DIR = "__test__";

// Use top-level await to perform cleanup exactly once per worker
await deleteFolder(TEST_ROOT_DIR);

// Enforce that all writes during tests happen under __test__/ prefix
const apiForGuard = bunnyApi();
apiForGuard.interceptors.request.use((config) => {
  const method = String(config.method || "").toLowerCase();
  if (method === "put" || method === "delete") {
    const urlPath = String(config.url || "").replace(/^\/+/, "");
    if (!urlPath.startsWith(`${TEST_ROOT_DIR}/`)) {
      throw new Error(`Tests must only write under ${TEST_ROOT_DIR}/. Got: ${config.url}`);
    }
  }
  return config;
});

// After all tests, clean up the test namespace as well
afterAll(async () => {
  await deleteFolder(TEST_ROOT_DIR);
  // Also cleanup local tmp-download directory
  const tmpDir = path.join(__dirname, "tmp-download");
  try {
    const entries = await fsp.readdir(tmpDir);
    await Promise.all(entries.map((name) => fsp.rm(path.join(tmpDir, name), { force: true, recursive: true })));
    // remove directory itself
    if (fs.existsSync(tmpDir)) {
      await fsp.rm(tmpDir, { force: true, recursive: true });
    }
  } catch {}
});
