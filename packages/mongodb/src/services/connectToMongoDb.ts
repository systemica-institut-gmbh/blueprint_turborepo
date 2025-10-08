import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose, { type ConnectOptions } from "mongoose";
import { getMongoConfig } from "../configs/mongodb";
import { autoGracefulShutdown } from "../processors/autoGracefulShutdown";

export async function connectToMongoDb(
  afterConnectCallback?: () => void,
): Promise<void> {
  try {
    const {
      DB_URL,
      DB_URL_DEVELOPMENT,
      DB_TIMEOUT,
      DB_POOL_SIZE,
      DB_TEST_REPLSET_COUNT,
      DB_TEST_INSTANCE_PORTS,
    } = getMongoConfig();
    let dbUrl;

    if (process.env.NODE_ENV === "test") {
      const mongo = await MongoMemoryReplSet.create({
        replSet: { count: Number(DB_TEST_REPLSET_COUNT) },
        instanceOpts: DB_TEST_INSTANCE_PORTS.map((port) => ({ port })),
      });
      const uri = mongo.getUri();
      dbUrl = uri;
    } else if (process.env.NODE_ENV === "development") {
      dbUrl = DB_URL_DEVELOPMENT;
    } else {
      dbUrl = DB_URL!;
    }

    if (!dbUrl) {
      console.error("DB_URL not found in environment variables.");
      return;
    }

    if (!/^mongodb(?:\+srv)?:\/\/.+/.test(dbUrl)) {
      console.error("Invalid MongoDB connection string.");
      throw new Error("Invalid MongoDB connection string.");
    }

    const options: ConnectOptions = {
      serverSelectionTimeoutMS: Number(DB_TIMEOUT),
      maxPoolSize: Number(DB_POOL_SIZE),
    };

    await mongoose.connect(dbUrl, options);
    console.info(`Connected to ${dbUrl}`);

    // Always install graceful shutdown hooks after establishing the connection
    autoGracefulShutdown();

    afterConnectCallback?.();
  } catch (err) {
    console.error(`Error connecting to database: ${err}`);
    process.exit(1);
  }
}

export { mongoose };
