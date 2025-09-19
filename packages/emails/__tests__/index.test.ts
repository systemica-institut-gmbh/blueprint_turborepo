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
let sendEmailWithTransport: any;
let renderEmailTemplate: any;

beforeAll(async () => {
  const mod = await import('../src/index');
  ({
    createTransport,
    verifyTransporter,
    sendEmail,
    sendEmailProcessor,
    sendEmailWithTransport,
    renderEmailTemplate,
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
    expect(sendEmail).toBeDefined();
    expect(sendEmailWithTransport).toBeDefined();
    expect(typeof sendEmailProcessor).toBe('function');
    expect(typeof sendEmail).toBe('function');
    expect(typeof sendEmailWithTransport).toBe('function');
  });

  it('should export render template function', () => {
    expect(renderEmailTemplate).toBeDefined();
    expect(typeof renderEmailTemplate).toBe('function');
  });
});
