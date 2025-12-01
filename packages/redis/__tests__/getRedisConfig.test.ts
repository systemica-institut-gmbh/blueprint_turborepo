import { describe, it, expect, beforeEach, afterEach } from "bun:test";

// Import the internal function for testing
const { getRedisConfig } = await import("../src/configs/redis");

describe("getRedisConfig", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    // Reset env for each test
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("should use default values when env vars are missing", () => {
    delete process.env.REDIS_HOST;
    delete process.env.REDIS_PORT;
    delete process.env.REDIS_DB;
    delete process.env.REDIS_PASSWORD;
    delete process.env.REDIS_MAX_RETRIES_PER_REQUEST;

    const config = getRedisConfig();

    expect(config.REDIS_HOST).toBe("127.0.0.1");
    expect(config.REDIS_PORT).toBe(6379);
    expect(config.REDIS_DB).toBe(0);
    expect(config.REDIS_PASSWORD).toBeUndefined();
    expect(config.REDIS_MAX_RETRIES_PER_REQUEST).toBeNull();
  });

  it("should parse REDIS_PORT as number", () => {
    process.env.REDIS_PORT = "6380";
    const config = getRedisConfig();
    expect(config.REDIS_PORT).toBe(6380);
  });

  it("should parse REDIS_DB as number", () => {
    process.env.REDIS_DB = "1";
    const config = getRedisConfig();
    expect(config.REDIS_DB).toBe(1);
  });

  it("should handle password correctly", () => {
    process.env.REDIS_PASSWORD = "mypassword";
    const config = getRedisConfig();
    expect(config.REDIS_PASSWORD).toBe("mypassword");
  });

  it("should treat empty password string as undefined", () => {
    process.env.REDIS_PASSWORD = "";
    const config = getRedisConfig();
    expect(config.REDIS_PASSWORD).toBeUndefined();
  });

  it("should treat whitespace-only password as undefined", () => {
    process.env.REDIS_PASSWORD = "   ";
    const config = getRedisConfig();
    expect(config.REDIS_PASSWORD).toBeUndefined();
  });

  it("should parse REDIS_MAX_RETRIES_PER_REQUEST as number", () => {
    process.env.REDIS_MAX_RETRIES_PER_REQUEST = "5";
    const config = getRedisConfig();
    expect(config.REDIS_MAX_RETRIES_PER_REQUEST).toBe(5);
  });

  it("should parse 'null' string as null", () => {
    process.env.REDIS_MAX_RETRIES_PER_REQUEST = "null";
    const config = getRedisConfig();
    expect(config.REDIS_MAX_RETRIES_PER_REQUEST).toBeNull();
  });

  it("should throw error for invalid REDIS_MAX_RETRIES_PER_REQUEST", () => {
    process.env.REDIS_MAX_RETRIES_PER_REQUEST = "not-a-number";
    expect(() => getRedisConfig()).toThrow(
      "Environment variable REDIS_MAX_RETRIES_PER_REQUEST must be a number or 'null'",
    );
  });

  it("should use custom REDIS_HOST", () => {
    process.env.REDIS_HOST = "redis.example.com";
    const config = getRedisConfig();
    expect(config.REDIS_HOST).toBe("redis.example.com");
  });
});

