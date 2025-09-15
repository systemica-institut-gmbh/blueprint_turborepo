import { vi } from 'vitest';

// Mock Redis module
vi.mock('@repo/shared/configs/redis', () => ({
  initRedisClient: vi.fn().mockResolvedValue({
    get: vi.fn().mockResolvedValue(null),
    set: vi.fn().mockResolvedValue('OK'),
    del: vi.fn().mockResolvedValue(1),
    quit: vi.fn().mockResolvedValue('OK'),
    on: vi.fn(),
    connect: vi.fn().mockResolvedValue(undefined),
    isReady: true,
    isOpen: true
  })
}));

// Mock shared hono app to avoid Bun dependency issues
vi.mock('@repo/shared/hono/app', () => ({
  App: class MockApp {
    route = vi.fn().mockReturnThis();
    get = vi.fn().mockReturnThis();
    post = vi.fn().mockReturnThis();
    put = vi.fn().mockReturnThis();
    delete = vi.fn().mockReturnThis();
    use = vi.fn().mockReturnThis();
  }
}));

// Mock auth middleware
vi.mock('@repo/auth/middlewares', () => ({
  authenticateUser: vi.fn().mockImplementation(() => (c: any, next: any) => next())
}));

// Mock BullMQ configs that cause Bun issues
vi.mock('@repo/shared/configs/bullMq/bullBoard', () => ({
  serverAdapter: {
    setBasePath: vi.fn(),
    getRouter: vi.fn()
  }
}));