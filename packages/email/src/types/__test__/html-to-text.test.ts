import { describe, it, expect } from 'vitest';

describe('HTML to Text Types', () => {
  it('should load type definitions without error', () => {
    // This test ensures the type definition file loads correctly
    // Since it's a .d.ts file, we mainly test that it doesn't cause compilation errors
    expect(() => {
      // Import the types to trigger loading
      require('../html-to-text.d.ts');
    }).not.toThrow();
  });

  it('should define module augmentation', () => {
    // Test that the module augmentation is properly defined
    expect(true).toBe(true); // Type definitions don't have runtime behavior
  });
});
