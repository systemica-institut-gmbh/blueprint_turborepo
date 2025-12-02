import dotenv from "dotenv";
import dotenvExpand from "dotenv-expand";
import fs from "fs";
import path from "path";

/**
 * Loading dynamic config
 * @param pathNames
 */
// export const loadConfig = (...pathNames: string[]) => {
//   const env = process.env.NODE_ENV || "development"; // default to development
//   const folder = path.resolve(...pathNames);
//   const envPath = path.join(folder, `.env.${env}`);
//   if (fs.existsSync(envPath)) {
//     const config = dotenv.config({ path: envPath });
//     dotenvExpand.expand(config);
//   } else {
//     console.log("File not exist on path", envPath);
//   }
// };

/**
 * Loads environment variables from a specified set of directories.
 *
 * This function attempts to load environment variables from a `.env` file
 * in the given directory. If not found, it falls back to `.env.${NODE_ENV}`.
 * If `NODE_ENV` is not set, it defaults to 'development'. If no environment
 * file is found, a warning is logged. If an error occurs during loading, it is thrown.
 *
 * @param pathNames - The list of path segments that form the directory path
 *   where the `.env` file is located.
 *
 * @throws Will throw an error if loading the environment variables fails.
 */

export const loadConfig = (...pathNames: string[]) => {
  const env = process.env.NODE_ENV || "development";
  if (!process.env.NODE_ENV) {
    console.warn("NODE_ENV is not set. Defaulting to 'development'.");
  }

  const folder = path.resolve(...pathNames);
  const basePath = path.join(folder, `.env`);
  const envPath = path.join(folder, `.env.${env}`);
  try {
    // Prefer base .env; fallback to .env.${env}
    const candidatePath = fs.existsSync(basePath)
      ? basePath
      : fs.existsSync(envPath)
        ? envPath
        : null;

    if (candidatePath) {
      const config = dotenv.config({ path: candidatePath });
      dotenvExpand.expand(config);
      if (config.error) throw config.error;
      console.log(`Environment variables loaded from ${candidatePath}`);
    } else {
      // Log warning if no file is found
      console.warn(
        `No environment file found for ${env} or default configuration.`,
      );
    }
  } catch (error) {
    console.error("Failed to load environment variables.");
    throw error;
  }
};
