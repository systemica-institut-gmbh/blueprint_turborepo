import { describe, it, expect, mock } from "bun:test";
import { seedInitialDataProcessor, roleSeeder, userSeeder } from "../src/index";

describe("seeders", () => {
  it("should export seedInitialDataProcessor", () => {
    expect(seedInitialDataProcessor).toBeDefined();
    expect(typeof seedInitialDataProcessor).toBe("function");
  });

  it("should export roleSeeder", () => {
    expect(roleSeeder).toBeDefined();
    expect(typeof roleSeeder).toBe("function");
  });

  it("should export userSeeder", () => {
    expect(userSeeder).toBeDefined();
    expect(typeof userSeeder).toBe("function");
  });

  it("should handle errors gracefully in seedInitialDataProcessor", async () => {
    const consoleErrorSpy = mock(() => {});
    const originalError = console.error;
    console.error = consoleErrorSpy;

    mock.module("@repo/auth", () => ({
      Role: {
        findOne: mock(() => Promise.reject(new Error("DB error"))),
      },
      baseRoles: [],
    }));

    await seedInitialDataProcessor();

    expect(consoleErrorSpy).toHaveBeenCalled();

    console.error = originalError;
  });
});

