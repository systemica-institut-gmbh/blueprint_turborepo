import path from "path";
import { loadConfig } from "@repo/utils/env/loadConfig";

// Load env from this test folder (__tests__/.env.test) using shared loader
loadConfig(path.join(__dirname));
