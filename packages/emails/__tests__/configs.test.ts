import { describe, it, expect, beforeEach } from 'bun:test';
import {
  configs,
  setConfig,
  setCustomBranding,
  clearCustomBranding,
  getConfig,
  resolveBranding,
  addConfig,
  updateConfig
} from '../src/configs/index';

describe('Email Configs', () => {
  beforeEach(() => {
    // Reset to default config before each test
    setConfig('default');
    clearCustomBranding();
    
    // Clear any test configs
    Object.keys(configs).forEach(key => {
      if (key !== 'default') {
        delete configs[key];
      }
    });
  });

  describe('setConfig', () => {
    it('should set config to existing key', () => {
      addConfig('test');
      expect(() => setConfig('test')).not.toThrow();
    });

    it('should throw error for non-existent config key', () => {
      expect(() => setConfig('nonexistent' as any)).toThrow('Config "nonexistent" not found');
    });
  });

  describe('setCustomBranding and clearCustomBranding', () => {
    it('should set and clear custom branding', () => {
      const brandingData = { logoSrc: 'test-logo.png' };
      setCustomBranding(brandingData);
      
      const config = getConfig();
      expect(config.headerData.logoSrc).toBe('test-logo.png');
      
      clearCustomBranding();
      const configAfterClear = getConfig();
      expect(configAfterClear.headerData.logoSrc).toBe(process.env.EMAIL_LOGO_SRC);
    });
  });

  describe('getConfig', () => {
    it('should return base config when no custom branding', () => {
      const config = getConfig();
      expect(config).toHaveProperty('emailFrom');
      expect(config).toHaveProperty('headerData');
      expect(config).toHaveProperty('footerData');
      expect(config).toHaveProperty('closingData');
    });

    it('should apply custom branding when set', () => {
      const customBranding = {
        logoSrc: 'custom-logo.png',
        logoHref: 'https://custom.com',
        logoAlt: 'Custom Logo',
        senderFooterName: 'Custom Company',
        senderClosingName: 'Custom Sender'
      };
      
      setCustomBranding(customBranding);
      const config = getConfig();
      
      expect(config.headerData.logoSrc).toBe('custom-logo.png');
      expect(config.headerData.logoHref).toBe('https://custom.com');
      expect(config.headerData.logoAlt).toBe('Custom Logo');
      expect(config.footerData.senderFooterName).toBe('Custom Company');
      expect(config.closingData.senderClosingName).toBe('Custom Sender');
    });

    it('should handle environment variables correctly', () => {
      const originalEnv = process.env;
      process.env = {
        ...originalEnv,
        SMTP_POOL: 'true',
        SMTP_MAX_CONNECTIONS: '10',
        SMTP_SECURE: 'false',
        SMTP_REJECT_UNAUTHORIZED: '1',
        SMTP_REQUIRE_TLS: 'yes'
      };

      const config = getConfig();
      expect(config.pool).toBe(true);
      expect(config.maxConnections).toBe(10);
      expect(config.secure).toBe(false);
      expect(config.rejectUnauthorized).toBe(true);
      expect(config.requireTLS).toBe(true);

      process.env = originalEnv;
    });

    it('should handle invalid environment variables gracefully', () => {
      const originalEnv = process.env;
      process.env = {
        ...originalEnv,
        SMTP_MAX_CONNECTIONS: 'invalid',
        SMTP_POOL: 'invalid'
      };

      const config = getConfig();
      // When invalid, should fall back to default config values
      expect(config.maxConnections).toBe(configs.default.maxConnections);
      expect(typeof config.pool).toBe('boolean');

      process.env = originalEnv;
    });
  });

  describe('resolveBranding', () => {
    it('should merge branding overrides with base config', () => {
      const branding = {
        logoSrc: 'override-logo.png',
        senderFooterName: 'Override Company'
      };

      const result = resolveBranding(branding);
      
      expect(result.headerData.logoSrc).toBe('override-logo.png');
      expect(result.footerData.senderFooterName).toBe('Override Company');
    });

    it('should handle null/undefined branding', () => {
      const result1 = resolveBranding(null);
      const result2 = resolveBranding(undefined);
      
      expect(result1).toHaveProperty('headerData');
      expect(result1).toHaveProperty('footerData');
      expect(result1).toHaveProperty('closingData');
      
      expect(result2).toHaveProperty('headerData');
      expect(result2).toHaveProperty('footerData');
      expect(result2).toHaveProperty('closingData');
    });

    it('should use custom base config when provided', () => {
      const customBase = {
        headerData: { logoSrc: 'base-logo.png' },
        footerData: { senderFooterName: 'Base Company' },
        closingData: { senderClosingName: 'Base Sender' }
      };

      const result = resolveBranding({}, customBase);
      expect(result.headerData.logoSrc).toBe('base-logo.png');
      expect(result.footerData.senderFooterName).toBe('Base Company');
    });

    it('should handle undefined values in branding overrides', () => {
      const branding = {
        logoSrc: undefined,
        logoHref: 'https://example.com',
        senderFooterName: undefined
      };

      const result = resolveBranding(branding);
      expect(result.headerData.logoHref).toBe('https://example.com');
      // undefined values should not override base config
      expect(result.headerData.logoSrc).toBe(process.env.EMAIL_LOGO_SRC);
    });
  });

  describe('addConfig and updateConfig', () => {
    it('should add new config', () => {
      addConfig('newConfig');
      expect(configs.newConfig).toEqual({});
    });

    it('should update existing config', () => {
      addConfig('testConfig');
      const updateData = {
        emailHost: 'test.smtp.com',
        cssVariables: { '--primary-color': '#ff0000' },
        headerData: { logoSrc: 'test-logo.png' },
        footerData: { senderFooterName: 'Test Company' },
        closingData: { senderClosingName: 'Test Sender' }
      };

      updateConfig('testConfig', updateData);
      
      expect(configs.testConfig.emailHost).toBe('test.smtp.com');
      expect(configs.testConfig.cssVariables['--primary-color']).toBe('#ff0000');
      expect(configs.testConfig.headerData.logoSrc).toBe('test-logo.png');
      expect(configs.testConfig.footerData.senderFooterName).toBe('Test Company');
      expect(configs.testConfig.closingData.senderClosingName).toBe('Test Sender');
    });

    it('should merge with default config when updating', () => {
      addConfig('testConfig');
      updateConfig('testConfig', { emailHost: 'test.smtp.com' });
      
      // Should have default config properties plus the update
      expect(configs.testConfig.emailHost).toBe('test.smtp.com');
      expect(configs.testConfig.cssVariables).toEqual(configs.default.cssVariables);
    });

    it('should throw error when updating non-existent config', () => {
      expect(() => updateConfig('nonexistent', {})).toThrow('Config "nonexistent" not found. Use addConfig first.');
    });

    it('should merge nested objects correctly', () => {
      addConfig('testConfig');
      configs.testConfig = {
        cssVariables: { '--existing-color': '#000000' },
        headerData: { logoAlt: 'Existing Alt' }
      };

      updateConfig('testConfig', {
        cssVariables: { '--new-color': '#ffffff' },
        headerData: { logoSrc: 'new-logo.png' }
      });

      expect(configs.testConfig.cssVariables['--existing-color']).toBe('#000000');
      expect(configs.testConfig.cssVariables['--new-color']).toBe('#ffffff');
      expect(configs.testConfig.headerData.logoAlt).toBe('Existing Alt');
      expect(configs.testConfig.headerData.logoSrc).toBe('new-logo.png');
    });
  });

  describe('utility functions', () => {
    it('should handle exists function edge cases', () => {
      const originalEnv = process.env;
      process.env = { ...originalEnv, SMTP_HOST: '' };
      
      const configWithEmpty = getConfig();
      // Empty string should fall back to default, but emailHost in default is also undefined
      expect(configWithEmpty.emailHost).toBe('');
      
      process.env = originalEnv;
    });

    it('should handle num function with various inputs', () => {
      const originalEnv = process.env;
      
      // Test with valid number
      process.env = { ...originalEnv, SMTP_MAX_CONNECTIONS: '5' };
      let config = getConfig();
      expect(config.maxConnections).toBe(5);
      
      // Test with invalid number - should fall back to default
      process.env = { ...originalEnv, SMTP_MAX_CONNECTIONS: 'not-a-number' };
      config = getConfig();
      expect(config.maxConnections).toBe(configs.default.maxConnections);
      
      // Test with null - should fall back to default
      process.env = { ...originalEnv, SMTP_MAX_CONNECTIONS: null as any };
      config = getConfig();
      expect(config.maxConnections).toBe(configs.default.maxConnections);
      
      process.env = originalEnv;
    });
  });
});
