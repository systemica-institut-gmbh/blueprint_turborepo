import { describe, it, expect, beforeAll } from 'bun:test';
import { mock } from 'bun:test';

// Mock auth middleware BEFORE importing the index, to avoid pulling in users model via routes
mock.module("@repo/auth/middlewares", () => ({
  authenticateUser: mock(() => async (_c: any, next: any) => {
    await next();
  })
}));

let createTransport: any;
let verifyTransporter: any;
let sendEmail: any;
let sendEmailProcessor: any;
let renderEmailTemplateProcessor: any;

beforeAll(async () => {
  const mod = await import('../src/index');
  ({
    createTransport,
    verifyTransporter,
    sendEmail,
    sendEmailProcessor,
    renderEmailTemplateProcessor,
  } = mod as any);
});

describe('Email Package Exports', () => {
  it('should export transport functions', () => {
    expect(createTransport).toBeDefined();
    expect(verifyTransporter).toBeDefined();
    expect(typeof createTransport).toBe('function');
    expect(typeof verifyTransporter).toBe('function');
  });

  it('should export send email functions', () => {
    expect(sendEmailProcessor).toBeDefined();
    expect(typeof sendEmailProcessor).toBe('function');
  });

  it('should export render template function', () => {
    expect(renderEmailTemplateProcessor).toBeDefined();
    expect(typeof renderEmailTemplateProcessor).toBe('function');
  });
});
