console.log("Hello via Bun!");
import { loadConfig } from "@repo/shared/utils/env/loadConfig";
import { connectToMongoDB } from "@repo/shared/configs/mongodb";
import { seedInitialDataProcessor } from "./src/processors";

// Load env similar to the API app (shared and package-level)
loadConfig(__dirname, "..");
loadConfig(__dirname, "../..");
// Additionally load from the sample API app if present (reuses its .env.*)
loadConfig(__dirname, "../../apps/sample/api");
// Load from apps/sample where DB_URL variables are defined
loadConfig(__dirname, "../../apps/sample");

async function run() {
  try {
    await connectToMongoDB();
    await seedInitialDataProcessor();
    console.log("Seeding completed successfully.");
    process.exit(0);
  } catch (err) {
    console.error("Seeding failed:", err);
    process.exit(1);
  }
}

run();