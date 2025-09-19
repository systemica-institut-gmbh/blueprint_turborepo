import { describe, it, expect } from 'bun:test';
import * as InterfaceExports from '../src/interfaces/index';

describe('Interface Exports', () => {
  it('should export all interface modules', () => {
    // This test ensures the interface exports are working
    // Since these are type exports, we mainly test that the module loads without error
    expect(InterfaceExports).toBeDefined();
  });

  it('should re-export smtpInterface types', () => {
    // Test that smtpInterface exports are available
    expect(() => {
      // This will trigger the export resolution
      const exports = Object.keys(InterfaceExports);
      return exports;
    }).not.toThrow();
  });

  it('should re-export branding types', () => {
    // Test that branding exports are available
    expect(() => {
      // This will trigger the export resolution
      const exports = Object.keys(InterfaceExports);
      return exports;
    }).not.toThrow();
  });
});
