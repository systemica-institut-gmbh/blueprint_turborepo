#!/usr/bin/env ts-node

import { Command } from "commander";
import mongoose from "mongoose";
import {
  RewrappingService,
  RewrappingJobConfig,
  RewrappingStats,
} from "../src/keyManagement/rewrappingService";
import { logger } from "../src/utils/logger";

// Load environment variables
require("dotenv").config();

export class RewrappingJob {
  private rewrappingService: RewrappingService;

  constructor() {
    this.rewrappingService = new RewrappingService();
  }

  /**
   * Execute the rewrapping job
   */
  async executeRewrapping(
    config: RewrappingJobConfig,
  ): Promise<RewrappingStats> {
    const {
      kekToRotate,
      fromVersion,
      toVersion,
      collections,
      batchSize = 100,
      dryRun = false,
    } = config;

    console.log(`Starting KEK re-wrapping job`);
    console.log(`KEK: ${kekToRotate}`);
    console.log(`From: ${fromVersion} → To: ${toVersion}`);
    console.log(
      `Collections: ${collections.length > 0 ? collections.join(", ") : "ALL (auto-discovered)"}`,
    );
    console.log(`Batch Size: ${batchSize}`);
    console.log(`Dry Run: ${dryRun}`);
    console.log(`Started: ${new Date().toISOString()}\n`);

    // Initialize services
    await this.rewrappingService.initialize();

    // Validate new KEK version exists
    console.log(` Validating KEK ${kekToRotate} version ${toVersion}...`);
    const isValidKEK = await this.rewrappingService.validateKEKVersion(
      kekToRotate,
      toVersion,
    );
    if (!isValidKEK) {
      throw new Error(
        `KEK ${kekToRotate} version ${toVersion} is not accessible`,
      );
    }
    console.log(` KEK ${kekToRotate} version ${toVersion} is valid\n`);

    const stats: RewrappingStats = {
      totalProcessed: 0,
      totalSuccess: 0,
      totalFailed: 0,
      collectionStats: {},
    };

    // Connect to MongoDB if not already connected
    if (mongoose.connection.readyState === 0) {
      const mongoUri =
        process.env.MONGODB_URI || "mongodb://localhost:27017/encryption-demo";
      console.log(
        ` Connecting to MongoDB: ${mongoUri.replace(/\/\/[^@]+@/, "//***:***@")}`,
      );
      await mongoose.connect(mongoUri);
      console.log(` Connected to MongoDB\n`);
    }

    // Process each collection
    for (const collectionName of collections) {
      console.log(` Processing collection: ${collectionName}`);

      try {
        // Resolve model by name if it exists; otherwise use a dynamic model bound to the collection
        let Model: any;
        try {
          Model = mongoose.model(collectionName);
        } catch {
          const schema = new mongoose.Schema(
            {},
            {
              strict: false,
              collection: collectionName,
            },
          );
          Model = mongoose.model(collectionName, schema, collectionName);
        }

        // Get impact analysis
        console.log(` Analyzing impact...`);
        const impact = await this.rewrappingService.getImpactAnalysis(
          Model,
          kekToRotate,
          fromVersion,
        );
        console.log(` Total documents: ${impact.totalDocuments}`);
        console.log(
          ` Documents with encryption: ${impact.documentsWithEncryption}`,
        );
        console.log(` Documents to rewrap: ${impact.documentsToRewrap}`);
        console.log(` Fields to rewrap: ${impact.fieldsToRewrap}`);

        if (impact.documentsToRewrap === 0) {
          console.log(`No documents need rewrapping in ${collectionName}\n`);
          stats.collectionStats[collectionName] = {
            processed: 0,
            success: 0,
            failed: 0,
          };
          continue;
        }

        // Initialize collection stats
        stats.collectionStats[collectionName] = {
          processed: 0,
          success: 0,
          failed: 0,
        };

        const totalDocs = impact.documentsWithEncryption;
        let processedInCollection = 0;

        // Process in batches
        console.log(` Processing in batches of ${batchSize}...`);

        for (let skip = 0; skip < totalDocs; skip += batchSize) {
          const batch = await Model.find({ _encryption: { $exists: true } })
            .skip(skip)
            .limit(batchSize);

          if (batch.length === 0) break;

          console.log(
            ` Processing batch ${Math.floor(skip / batchSize) + 1} (documents ${skip + 1}-${skip + batch.length})...`,
          );

          for (const doc of batch) {
            try {
              const success = await this.rewrappingService.rewrapDocument(
                doc,
                kekToRotate,
                fromVersion,
                toVersion,
                dryRun,
              );

              if (success) {
                stats.totalSuccess++;
                stats.collectionStats[collectionName].success++;
              } else {
                stats.totalFailed++;
                stats.collectionStats[collectionName].failed++;
              }
            } catch (error) {
              console.error(
                ` Failed to rewrap document ${doc._id}:`,
                error instanceof Error ? error.message : error,
              );
              stats.totalFailed++;
              stats.collectionStats[collectionName].failed++;
            }

            stats.totalProcessed++;
            stats.collectionStats[collectionName].processed++;
            processedInCollection++;
          }

          // Progress update
          const progress = Math.min(
            (processedInCollection / totalDocs) * 100,
            100,
          ).toFixed(1);
          console.log(
            ` Progress: ${progress}% (${stats.collectionStats[collectionName].success} success, ${stats.collectionStats[collectionName].failed} failed)`,
          );
        }

        console.log(
          ` Completed ${collectionName}: ${stats.collectionStats[collectionName].success} success, ${stats.collectionStats[collectionName].failed} failed\n`,
        );
      } catch (error) {
        console.error(
          ` Error processing collection ${collectionName}:`,
          error instanceof Error ? error.message : error,
        );
        stats.collectionStats[collectionName] = {
          processed: 0,
          success: 0,
          failed: 1,
        };
        stats.totalFailed++;
      }
    }

    // Final summary
    console.log(` Re-wrapping job completed!`);
    console.log(` Total processed: ${stats.totalProcessed}`);
    console.log(` Successful: ${stats.totalSuccess}`);
    console.log(` Failed: ${stats.totalFailed}`);
    console.log(
      ` Success rate: ${stats.totalProcessed > 0 ? ((stats.totalSuccess / stats.totalProcessed) * 100).toFixed(1) : "0"}%`,
    );
    console.log(` Completed: ${new Date().toISOString()}`);

    if (dryRun) {
      console.log(
        `\n This was a DRY RUN - no changes were made to the database`,
      );
    }

    // Print collection breakdown
    console.log(`\n Collection breakdown:`);
    for (const [collection, collectionStatsEntry] of Object.entries(
      stats.collectionStats,
    )) {
      console.log(
        ` ${collection}: ${collectionStatsEntry.success} success, ${collectionStatsEntry.failed} failed (${collectionStatsEntry.processed} total)`,
      );
    }

    return stats;
  }
}

// CLI interface
const program = new Command();

program
  .name("rewrap-keys")
  .description("Re-wrap encrypted data with new KEKs without re-encrypting")
  .version("1.0.0")
  .requiredOption("--kek <kek>", "KEK to rotate (KEK1 or KEK2)")
  .requiredOption("--from <version>", "Old KEK version (e.g., v1)")
  .requiredOption("--to <version>", "New KEK version (e.g., v2)")
  .option(
    "--collections <collections>",
    "Comma-separated list of collection names (optional: defaults to all collections)",
  )
  .option("--batch-size <size>", "Batch size for processing", "100")
  .option("--dry-run", "Preview changes without applying them", false)
  .option(
    "--mongodb-uri <uri>",
    "MongoDB connection string (or use MONGODB_URI env var)",
  )
  .action(async (options) => {
    try {
      // Validate KEK parameter
      if (!["KEK1", "KEK2"].includes(options.kek)) {
        console.error(" Error: --kek must be either KEK1 or KEK2");
        process.exit(1);
      }

      // Set MongoDB URI if provided
      if (options.mongodbUri) {
        process.env.MONGODB_URI = options.mongodbUri;
      }

      // Ensure DB connection for discovery if needed
      if (mongoose.connection.readyState === 0) {
        const mongoUri =
          process.env.MONGODB_URI ||
          "mongodb://localhost:27017/encryption-demo";
        console.log(
          ` Connecting to MongoDB: ${mongoUri.replace(/\/\/[^@]+@/, "//***:***@")}`,
        );
        await mongoose.connect(mongoUri);
        console.log(` Connected to MongoDB\n`);
      }

      // Parse or auto-discover collections
      let collections: string[] = [];
      if (
        options.collections &&
        String(options.collections).trim().length > 0
      ) {
        collections = String(options.collections)
          .split(",")
          .map((c: string) => c.trim())
          .filter((c: string) => c);
      } else {
        console.log(
          " No collections provided. Discovering all collections in the database...",
        );
        const colInfos = await mongoose.connection.db
          .listCollections()
          .toArray();
        collections = colInfos
          .map((ci: any) => ci.name)
          .filter((name: string) => !!name && !name.startsWith("system."));
        if (collections.length === 0) {
          console.error(" Error: No collections found in the database");
          process.exit(1);
        }
        console.log(` Discovered ${collections.length} collections`);
      }

      // Parse batch size
      const batchSize = parseInt(options.batchSize);
      if (isNaN(batchSize) || batchSize <= 0) {
        console.error(" Error: --batch-size must be a positive number");
        process.exit(1);
      }

      // Create and run the job
      const job = new RewrappingJob();
      const stats = await job.executeRewrapping({
        kekToRotate: options.kek as "KEK1" | "KEK2",
        fromVersion: options.from,
        toVersion: options.to,
        collections,
        batchSize,
        dryRun: options.dryRun,
      });

      // Exit with appropriate code
      process.exit(stats.totalFailed > 0 ? 1 : 0);
    } catch (error) {
      console.error(
        " Job failed:",
        error instanceof Error ? error.message : error,
      );
      logger.error("Rewrapping job failed", error);
      process.exit(1);
    } finally {
      // Ensure MongoDB connection is closed
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
    }
  });

// Handle unhandled rejections
process.on("unhandledRejection", (reason, promise) => {
  console.error(" Unhandled Rejection at:", promise, "reason:", reason);
  process.exit(1);
});

// Handle uncaught exceptions
process.on("uncaughtException", (error) => {
  console.error(" Uncaught Exception:", error);
  process.exit(1);
});

// Parse CLI arguments
if (require.main === module) {
  program.parse();
}

export { program };
