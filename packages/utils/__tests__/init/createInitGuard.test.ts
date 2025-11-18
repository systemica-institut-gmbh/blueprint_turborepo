import { describe, it, expect } from "bun:test";
import { createInitGuard } from "../../src";

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("init/createInitGuard", () => {
  it("init ensures singleton across concurrent calls and warmup matches init", async () => {
    let createCount = 0;
    const d = deferred<number>();
    const guard = createInitGuard<number>({
      create: async () => {
        createCount++;
        return d.promise;
      },
    });

    // Not initialized at start
    expect(guard.isInitialized()).toBe(false);
    expect(guard.isInitializing()).toBe(false);
    expect(guard.peek()).toBeNull();

    const p1 = guard.init();
    const p2 = guard.warmup();
    expect(guard.isInitializing()).toBe(true);
    expect(createCount).toBe(1);

    d.resolve(42);
    const [v1, v2] = await Promise.all([p1, p2]);
    expect(v1).toBe(42);
    expect(v2).toBe(42);
    expect(guard.isInitialized()).toBe(true);
    expect(guard.isInitializing()).toBe(false);
    expect(guard.peek()).toBe(42);
  });

  it("reset clears instance; destroy invokes provided destroy", async () => {
    let createCount = 0;
    let destroyCount = 0;
    let phase = 1;
    const d1 = deferred<number>();
    const d2 = deferred<number>();
    const guard = createInitGuard<number>({
      create: async () => {
        createCount++;
        return phase === 1 ? d1.promise : d2.promise;
      },
      destroy: async () => {
        destroyCount++;
      },
    });

    const p1 = guard.init();
    d1.resolve(100);
    await p1;
    expect(createCount).toBe(1);
    expect(guard.peek()).toBe(100);

    guard.reset();
    expect(guard.isInitialized()).toBe(false);
    expect(guard.peek()).toBeNull();

    phase = 2;
    const p2 = guard.init();
    d2.resolve(200);
    await p2;
    expect(createCount).toBe(2);
    expect(guard.peek()).toBe(200);

    await guard.destroy();
    expect(destroyCount).toBe(1);
    expect(guard.isInitialized()).toBe(false);
    expect(guard.peek()).toBeNull();
  });
});


