import { describe, it, expect } from 'vitest';
import * as EmailPackage from '../index';

describe('Email Package Exports', () => {
  it('should export transport functions', () => {
    expect(EmailPackage.createTransport).toBeDefined();
    expect(EmailPackage.verifyTransporter).toBeDefined();
    expect(typeof EmailPackage.createTransport).toBe('function');
    expect(typeof EmailPackage.verifyTransporter).toBe('function');
  });

  it('should export email template functions', () => {
    expect(EmailPackage.renderEmailTemplateProcessor).toBeDefined();
    expect(EmailPackage.renderEmailTemplate).toBeDefined();
    expect(EmailPackage.clearEmailRedisCache).toBeDefined();
    expect(typeof EmailPackage.renderEmailTemplateProcessor).toBe('function');
    expect(typeof EmailPackage.renderEmailTemplate).toBe('function');
    expect(typeof EmailPackage.clearEmailRedisCache).toBe('function');
  });

  it('should export send email functions', () => {
    expect(EmailPackage.sendEmailProcessor).toBeDefined();
    expect(EmailPackage.sendEmail).toBeDefined();
    expect(typeof EmailPackage.sendEmailProcessor).toBe('function');
    expect(typeof EmailPackage.sendEmail).toBe('function');
  });

  it('should export email config', () => {
    expect(EmailPackage.EmailConfig).toBeDefined();
    expect(typeof EmailPackage.EmailConfig).toBe('object');
  });

  it('should export route registration function', () => {
    expect(EmailPackage.registerEmailRoutes).toBeDefined();
    expect(typeof EmailPackage.registerEmailRoutes).toBe('function');
  });

  it('should export all interface types', () => {
    // These are type exports, so we can't test them at runtime
    // but we can ensure the module doesn't throw when importing
    expect(() => {
      const config = EmailPackage.EmailConfig;
      return config;
    }).not.toThrow();
  });

  it('should have all expected exports', () => {
    const expectedExports = [
      'createTransport',
      'verifyTransporter',
      'renderEmailTemplateProcessor',
      'sendEmailProcessor',
      'renderEmailTemplate',
      'sendEmail',
      'EmailConfig',
      'registerEmailRoutes',
      'clearEmailRedisCache'
    ];

    expectedExports.forEach(exportName => {
      expect(EmailPackage).toHaveProperty(exportName);
    });
  });

  it('should not have unexpected exports', () => {
    const actualExports = Object.keys(EmailPackage);
    const expectedExports = [
      'createTransport',
      'verifyTransporter',
      'renderEmailTemplateProcessor',
      'sendEmailProcessor',
      'renderEmailTemplate',
      'sendEmail',
      'EmailConfig',
      'registerEmailRoutes',
      'clearEmailRedisCache'
    ];

    // Allow for additional interface exports (they don't show up in Object.keys)
    actualExports.forEach(exportName => {
      expect(expectedExports).toContain(exportName);
    });
  });
});
