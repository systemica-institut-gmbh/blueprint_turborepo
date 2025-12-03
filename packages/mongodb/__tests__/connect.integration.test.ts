import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

import { pingMongoDb } from "../src/processors/pingMongoDb";
import { connectToMongoDb } from "../src/services/connectToMongoDb";

function setEnv(vars: Record<string, string>) {
  for (const [k, v] of Object.entries(vars)) process.env[k] = v;
}

async function waitForReadyState(state: number, timeoutMs = 5000) {
  const start = Date.now();
  while (mongoose.connection.readyState !== state) {
    if (Date.now() - start > timeoutMs) {
      throw new Error(
        `Timed out waiting for readyState ${state}, current=${mongoose.connection.readyState}`,
      );
    }
    await new Promise((r) => setTimeout(r, 50));
  }
}

describe("connectToMongoDb + pingMongoDb integration", () => {
  let mongo: MongoMemoryServer;

  beforeAll(async () => {
    // Use a single in-memory server and the development branch of connector for cleanup control
    mongo = await MongoMemoryServer.create();
    const uri = mongo.getUri();

    // Ensure required envs exist even if not used directly in this branch
    setEnv({
      NODE_ENV: "development",
      DB_URL: "mongodb://ignored:27017/ignored",
      DB_URL_DEVELOPMENT: uri,
      DB_TIMEOUT: "5000",
      DB_POOL_SIZE: "5",
      DB_TEST_REPLSET_COUNT: "1",
      DB_TEST_INSTANCE_PORTS: "29070,29071,29072",
    });
  });

  afterAll(async () => {
    try {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
    } finally {
      await mongo.stop();
    }
  });

  it("pings false when disconnected", async () => {
    expect(await pingMongoDb()).toBe(false);
  });

  it("connects and pings true; auto shutdown closes on signal", async () => {
    await connectToMongoDb();

    await waitForReadyState(1);
    expect(await pingMongoDb()).toBe(true);

    // Trigger graceful shutdown handlers installed by the connector
    process.emit("SIGINT");

    await waitForReadyState(0);
    expect(await pingMongoDb()).toBe(false);
  });
});
