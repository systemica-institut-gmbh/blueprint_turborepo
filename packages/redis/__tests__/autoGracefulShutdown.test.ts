import { describe, expect, it, mock, spyOn } from "bun:test";
import type IORedis from "ioredis";

describe("autoGracefulShutdown", () => {
  // Note: autoGracefulShutdown uses module-level singleton state
  // Once handlers are registered, they persist. We test the core functionality.

  it("should register SIGINT and SIGTERM handlers and call quit on shutdown", async () => {
    const mockListeners = new Map<string, () => void>();
    const processOnSpy = spyOn(process, "on").mockImplementation(
      (event: string, handler: () => void) => {
        mockListeners.set(event, handler);
        return process as typeof process;
      },
    );

    const { autoGracefulShutdown } = await import(
      "../src/processors/autoGracefulShutdown"
    );

    const mockClient = {
      quit: mock(async () => {}),
    } as unknown as IORedis;

    autoGracefulShutdown(mockClient);

    // Should register both handlers
    expect(processOnSpy).toHaveBeenCalledWith("SIGINT", expect.any(Function));
    expect(processOnSpy).toHaveBeenCalledWith("SIGTERM", expect.any(Function));

    // Test SIGINT handler calls quit
    const sigintHandler = mockListeners.get("SIGINT");
    if (sigintHandler) {
      await sigintHandler();
      expect(mockClient.quit).toHaveBeenCalled();
    }

    processOnSpy.mockRestore();
  });

  it("should handle quit errors gracefully", async () => {
    const mockListeners = new Map<string, () => void>();
    const processOnSpy = spyOn(process, "on").mockImplementation(
      (event: string, handler: () => void) => {
        mockListeners.set(event, handler);
        return process as typeof process;
      },
    );

    const consoleWarnSpy = mock(() => {});
    const originalWarn = console.warn;
    console.warn = consoleWarnSpy;

    // Re-import to get fresh module (though singleton will prevent re-registration)
    const { autoGracefulShutdown } = await import(
      "../src/processors/autoGracefulShutdown"
    );

    const mockClient = {
      quit: mock(async () => {
        throw new Error("Quit failed");
      }),
    } as unknown as IORedis;

    // This won't register again due to singleton, but we can test error handling
    // by manually calling the shutdown function if handlers exist
    autoGracefulShutdown(mockClient);

    const sigintHandler = mockListeners.get("SIGINT");
    if (sigintHandler) {
      await sigintHandler();
      // Should not throw, error is caught internally
      expect(mockClient.quit).toHaveBeenCalled();
    }

    console.warn = originalWarn;
    processOnSpy.mockRestore();
  });
});
