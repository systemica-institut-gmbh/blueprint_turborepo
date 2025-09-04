import path from "path";
import dotenv from "dotenv";

// Load env from __tests__/.env if present (Bun also loads root .env automatically)
dotenv.config({ path: path.join(__dirname, ".env") });

// Fail fast if required Bunny env vars are not set
const required = ["BUNNY_STORAGE_ZONE_NAME", "BUNNY_STORAGE_ACCESS_TOKEN", "BUNNY_PULL_ZONE_URL"];
for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required env var ${key}. Provide real Bunny credentials in __tests__/.env`);
  }
}
