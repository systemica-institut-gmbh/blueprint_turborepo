type Awaitable<T> = T | Promise<T>;

export interface InitGuardOptions<TService> {
  create: () => Awaitable<TService>;
  onReady?: (service: TService) => Awaitable<void>;
  destroy?: (service: TService) => Awaitable<void>;
}

export interface InitGuardHandle<TService> {
  init(): Promise<TService>;
  warmup(): Promise<TService>;
  reset(): void;
  destroy(): Promise<void>;
  isInitialized(): boolean;
  isInitializing(): boolean;
  peek(): TService | null;
}

export function createInitGuard<TService>(
  options: InitGuardOptions<TService>,
): InitGuardHandle<TService> {
  let instance: TService | null = null;
  let initPromise: Promise<TService> | null = null;
  let epoch = 0;

  const runInit = async (): Promise<TService> => {
    if (instance) {
      return instance;
    }
    if (initPromise) {
      return initPromise;
    }
    initPromise = (async () => {
      const myEpoch = epoch;
      try {
        const created = await options.create();
        if (options.onReady) {
          await options.onReady(created);
        }
        if (myEpoch === epoch) {
          instance = created;
        }
        return created;
      } finally {
        initPromise = null;
      }
    })();
    return initPromise;
  };

  return {
    init: runInit,
    warmup: runInit,
    reset() {
      epoch++;
      instance = null;
      initPromise = null;
    },
    async destroy() {
      const pending = initPromise;
      if (pending) {
        try {
          await pending;
        } catch {
          /* ignore */
        }
      }
      if (instance && options.destroy) {
        await options.destroy(instance);
      }
      epoch++;
      instance = null;
      initPromise = null;
    },
    isInitialized() {
      return instance !== null;
    },
    isInitializing() {
      return initPromise !== null && instance === null;
    },
    peek() {
      return instance;
    },
  };
}
