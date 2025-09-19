import { describe, it, expect } from 'bun:test';
import { upsertBrandingSchema } from '../src/schemas/branding';

describe('Branding Schema', () => {
  describe('upsertBrandingSchema', () => {
    it('should validate valid branding data', () => {
      const validData = {
        logoSrc: 'https://example.com/logo.png',
        logoHref: 'https://example.com',
        logoAlt: 'Company Logo',
        senderFooterName: 'Acme Corp',
        senderStreetAddress: '123 Main St',
        senderPlace: 'New York, NY',
        senderPostCode: '10001',
        senderVATorTaxID: 'VAT123456',
        senderTelephone: '+1-555-123-4567',
        senderEmailAddress: 'contact@example.com',
        senderWebAddress: 'https://example.com',
        senderClosingName: 'John Doe'
      };

      const result = upsertBrandingSchema.parse(validData);
      expect(result).toEqual(validData);
    });

    it('should validate empty object', () => {
      const result = upsertBrandingSchema.parse({});
      expect(result).toEqual({});
    });

    it('should validate partial data', () => {
      const partialData = {
        logoSrc: 'https://example.com/logo.png',
        senderFooterName: 'Acme Corp'
      };

      const result = upsertBrandingSchema.parse(partialData);
      expect(result).toEqual(partialData);
    });

    it('should reject invalid URL for logoSrc', () => {
      const invalidData = {
        logoSrc: 'not-a-url'
      };

      expect(() => upsertBrandingSchema.parse(invalidData)).toThrow();
    });

    it('should reject invalid URL for logoHref', () => {
      const invalidData = {
        logoHref: 'invalid-url'
      };

      expect(() => upsertBrandingSchema.parse(invalidData)).toThrow();
    });

    it('should reject invalid email for senderEmailAddress', () => {
      const invalidData = {
        senderEmailAddress: 'not-an-email'
      };

      expect(() => upsertBrandingSchema.parse(invalidData)).toThrow();
    });

    it('should accept valid email for senderEmailAddress', () => {
      const validData = {
        senderEmailAddress: 'test@example.com'
      };

      const result = upsertBrandingSchema.parse(validData);
      expect(result.senderEmailAddress).toBe('test@example.com');
    });

    it('should accept all string fields', () => {
      const stringFields = {
        logoAlt: 'Logo Alt Text',
        senderFooterName: 'Company Name',
        senderStreetAddress: '123 Street',
        senderPlace: 'City, State',
        senderPostCode: '12345',
        senderVATorTaxID: 'TAX123',
        senderTelephone: '555-1234',
        senderWebAddress: 'www.example.com',
        senderClosingName: 'Sender Name'
      };

      const result = upsertBrandingSchema.parse(stringFields);
      expect(result).toEqual(stringFields);
    });

    it('should reject non-string values for string fields', () => {
      const invalidData = {
        logoAlt: 123
      };

      expect(() => upsertBrandingSchema.parse(invalidData)).toThrow();
    });

    it('should reject non-string values for senderFooterName', () => {
      const invalidData = {
        senderFooterName: null
      };

      expect(() => upsertBrandingSchema.parse(invalidData)).toThrow();
    });

    it('should handle undefined values gracefully', () => {
      const dataWithUndefined = {
        logoSrc: undefined,
        senderFooterName: 'Valid Name'
      };

      const result = upsertBrandingSchema.parse(dataWithUndefined);
      expect(result).toEqual({ senderFooterName: 'Valid Name' });
    });
  });
});
