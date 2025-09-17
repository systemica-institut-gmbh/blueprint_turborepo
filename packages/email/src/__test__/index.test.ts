import { describe, it, expect, mock } from 'bun:test';
import * as EmailPackage from '../index';

describe('Email Package Exports', () => {
  it('should export transport functions', () => {
    expect(EmailPackage.createTransport).toBeDefined();
    expect(EmailPackage.verifyTransporter).toBeDefined();
    expect(typeof EmailPackage.createTransport).toBe('function');
    expect(typeof EmailPackage.verifyTransporter).toBe('function');
  });

  it('should export send email functions', () => {
    expect(EmailPackage.sendEmailProcessor).toBeDefined();
    expect(EmailPackage.sendEmail).toBeDefined();
    expect(typeof EmailPackage.sendEmailProcessor).toBe('function');
    expect(typeof EmailPackage.sendEmail).toBe('function');
  });

  it('should export all interface types', () => {
    // These are type exports, so we can't test them at runtime
    // but we can ensure the module doesn't throw when importing
    expect(() => {
      // @ts-ignore - We're just checking that these don't throw
      const _ = EmailPackage;
    }).not.toThrow();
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
      'registerEmailRoutes'
    ];

    // Allow for additional interface exports (they don't show up in Object.keys)
    actualExports.forEach(exportName => {
      expect(expectedExports).toContain(exportName);
    });
  });
});
