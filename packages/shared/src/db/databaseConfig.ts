import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose, { type ConnectOptions } from "mongoose";

/**
 * Connects to the MongoDB database.
 *
 * This function establishes a connection to the MongoDB database using the URL
 * defined in the environment variables. It also supports a callback function
 * to be executed after the connection is established.
 *
 * @param {Function} [afterConnectCallback] - Optional callback to execute after the database connection is established.
 * @returns {Promise<void>} A promise that resolves when the connection is established.
 */
export async function connectToDatabase(
  afterConnectCallback?: () => void
): Promise<void> {
  try {
    let dbUrl;

    if (process.env.NODE_ENV === "test") {
      // This will create an new instance of "MongoMemoryReplSet" and automatically start all Servers
      const mongo = await MongoMemoryReplSet.create({
        replSet: { count: 3 },
        instanceOpts: [{ port: 27070 }, { port: 27071 }, { port: 27072 }],
      }); // This will create an ReplSet with 4 members

      const uri = mongo.getUri();

      dbUrl = uri;
    } else if (process.env.NODE_ENV === "development") {
      dbUrl = process.env.DB_URL_DEVELOPMENT;
    } else {
      dbUrl = process.env.DB_URL!;
    }

    // Check if the database URL is defined
    if (!dbUrl) {
      console.error("DB_URL not found in environment variables.");
      return;
    }

    if (!/^mongodb(?:\+srv)?:\/\/.+/.test(dbUrl)) {
      console.error("Invalid MongoDB connection string.");
      throw new Error("Invalid MongoDB connection string.");
    }

    // Connection options for MongoDB
    const options: ConnectOptions = {
      serverSelectionTimeoutMS: parseInt(process.env.DB_TIMEOUT || "5000", 10),
      maxPoolSize: parseInt(process.env.DB_POOL_SIZE || "10", 10),
    };

    // Connect to the MongoDB database
    await mongoose.connect(dbUrl, options);
    console.info(`Connected to ${dbUrl}`);

    // Execute the after connection callback, if provided
    afterConnectCallback?.();
  } catch (err) {
    // Log any errors that occur during connection or seeding
    console.error(`Error connecting to database: ${err}`);
    process.exit(1); // Exit process on connection error
  }
}

export { mongoose };
