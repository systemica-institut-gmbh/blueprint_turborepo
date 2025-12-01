import { describe, it, expect, mock } from "bun:test";
import type IORedis from "ioredis";

const { pingRedis } = await import("../src/processors/pingRedis");

describe("pingRedis", () => {
  it("should return true when ping returns PONG", async () => {
    const mockClient = {
      ping: mock(async () => "PONG"),
    } as unknown as IORedis;

    const result = await pingRedis(mockClient);
    expect(result).toBe(true);
    expect(mockClient.ping).toHaveBeenCalledTimes(1);
  });

  it("should return false when ping returns non-PONG", async () => {
    const mockClient = {
      ping: mock(async () => "OK"),
    } as unknown as IORedis;

    const result = await pingRedis(mockClient);
    expect(result).toBe(false);
  });

  it("should return false when ping throws error", async () => {
    const mockClient = {
      ping: mock(async () => {
        throw new Error("Connection failed");
      }),
    } as unknown as IORedis;

    const result = await pingRedis(mockClient);
    expect(result).toBe(false);
  });

  it("should return false when ping throws non-Error", async () => {
    const mockClient = {
      ping: mock(async () => {
        throw "String error";
      }),
    } as unknown as IORedis;

    const result = await pingRedis(mockClient);
    expect(result).toBe(false);
  });
});

