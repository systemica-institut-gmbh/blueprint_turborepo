import { beforeEach, describe, expect, it } from "bun:test";

import { getMongoConfig } from "../src/configs/mongodb";

function withEnv<T>(env: Record<string, string>, fn: () => T): T {
  const prev: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) {
    prev[k] = process.env[k];
    process.env[k] = env[k];
  }
  try {
    return fn();
  } finally {
    for (const k of Object.keys(env)) {
      if (prev[k] === undefined) delete process.env[k];
      else process.env[k] = prev[k];
    }
  }
}

describe("getMongoConfig", () => {
  beforeEach(() => {
    delete process.env.DB_URL;
    delete process.env.DB_URL_DEVELOPMENT;
    delete process.env.DB_TIMEOUT;
    delete process.env.DB_POOL_SIZE;
    delete process.env.DB_TEST_REPLSET_COUNT;
    delete process.env.DB_TEST_INSTANCE_PORTS;
  });

  it("parses valid env and coerces ports", () => {
    const cfg = withEnv(
      {
        DB_URL: "mongodb://prod:27017/app",
        DB_URL_DEVELOPMENT: "mongodb://localhost:27017/dev",
        DB_TIMEOUT: "5000",
        DB_POOL_SIZE: "10",
        DB_TEST_REPLSET_COUNT: "3",
        DB_TEST_INSTANCE_PORTS: "27070, 27071, 27072",
      },
      () => getMongoConfig(),
    );

    expect(cfg.DB_URL).toBe("mongodb://prod:27017/app");
    expect(cfg.DB_URL_DEVELOPMENT).toBe("mongodb://localhost:27017/dev");
    expect(cfg.DB_TIMEOUT).toBe(5000);
    expect(cfg.DB_POOL_SIZE).toBe(10);
    expect(cfg.DB_TEST_REPLSET_COUNT).toBe(3);
    expect(cfg.DB_TEST_INSTANCE_PORTS).toEqual([27070, 27071, 27072]);
  });

  it("throws when ports list empty or invalid", () => {
    withEnv(
      {
        DB_URL: "mongodb://prod:27017/app",
        DB_URL_DEVELOPMENT: "mongodb://localhost:27017/dev",
        DB_TIMEOUT: "5000",
        DB_POOL_SIZE: "10",
        DB_TEST_REPLSET_COUNT: "3",
        DB_TEST_INSTANCE_PORTS: ", ,, ",
      },
      () => {
        expect(() => getMongoConfig()).toThrow(
          /DB_TEST_INSTANCE_PORTS must contain at least one valid number/,
        );
      },
    );
  });
});
