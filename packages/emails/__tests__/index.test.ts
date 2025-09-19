import { describe, it, expect, beforeAll, afterAll } from 'bun:test';
import { 
  createTransport, 
  verifyTransporter, 
  sendEmail, 
  sendEmailProcessor,
  sendEmailWithTransport,
  renderEmailTemplate 
} from '../src/index';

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
