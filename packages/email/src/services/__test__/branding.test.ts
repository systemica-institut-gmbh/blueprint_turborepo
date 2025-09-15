import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  getBrandingForUser,
  upsertBrandingForUser,
  getBrandingDocument,
  deleteBrandingForUser
} from '../branding';
import { EmailBrandingModel } from '../../models/EmailBranding';

// Mock the EmailBrandingModel
vi.mock('../../models/EmailBranding', () => ({
  EmailBrandingModel: {
    findOne: vi.fn(),
    updateOne: vi.fn(),
    deleteOne: vi.fn()
  }
}));

describe('Branding Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getBrandingForUser', () => {
    it('should return null when userId is not provided', async () => {
      const result = await getBrandingForUser();
      expect(result).toBeNull();
    });

    it('should return null when userId is empty string', async () => {
      const result = await getBrandingForUser('');
      expect(result).toBeNull();
    });

    it('should return null when no document found', async () => {
      vi.mocked(EmailBrandingModel.findOne).mockReturnValue({
        lean: vi.fn().mockResolvedValue(null)
      } as any);

      const result = await getBrandingForUser('user123');
      expect(result).toBeNull();
      expect(EmailBrandingModel.findOne).toHaveBeenCalledWith({ userId: 'user123' });
    });

    it('should return branding data without metadata fields', async () => {
      const mockDoc = {
        _id: 'doc123',
        userId: 'user123',
        logoSrc: 'logo.png',
        logoHref: 'https://example.com',
        logoAlt: 'Logo',
        senderFooterName: 'Company Name',
        createdAt: new Date(),
        updatedAt: new Date(),
        __v: 0
      };

      vi.mocked(EmailBrandingModel.findOne).mockReturnValue({
        lean: vi.fn().mockResolvedValue(mockDoc)
      } as any);

      const result = await getBrandingForUser('user123');
      
      expect(result).toEqual({
        logoSrc: 'logo.png',
        logoHref: 'https://example.com',
        logoAlt: 'Logo',
        senderFooterName: 'Company Name'
      });
      
      // Ensure metadata fields are excluded
      expect(result).not.toHaveProperty('_id');
      expect(result).not.toHaveProperty('userId');
      expect(result).not.toHaveProperty('createdAt');
      expect(result).not.toHaveProperty('updatedAt');
      expect(result).not.toHaveProperty('__v');
    });
  });

  describe('upsertBrandingForUser', () => {
    it('should upsert branding data for user', async () => {
      const userId = 'user123';
      const brandingData = {
        logoSrc: 'new-logo.png',
        logoHref: 'https://newsite.com',
        senderFooterName: 'New Company'
      };

      vi.mocked(EmailBrandingModel.updateOne).mockResolvedValue({} as any);

      await upsertBrandingForUser(userId, brandingData);

      expect(EmailBrandingModel.updateOne).toHaveBeenCalledWith(
        { userId },
        {
          $set: brandingData,
          $setOnInsert: { userId }
        },
        { upsert: true }
      );
    });

    it('should handle empty branding data', async () => {
      const userId = 'user123';
      const brandingData = {};

      vi.mocked(EmailBrandingModel.updateOne).mockResolvedValue({} as any);

      await upsertBrandingForUser(userId, brandingData);

      expect(EmailBrandingModel.updateOne).toHaveBeenCalledWith(
        { userId },
        {
          $set: brandingData,
          $setOnInsert: { userId }
        },
        { upsert: true }
      );
    });
  });

  describe('getBrandingDocument', () => {
    it('should return full branding document', async () => {
      const mockDoc = {
        _id: 'doc123',
        userId: 'user123',
        logoSrc: 'logo.png',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      vi.mocked(EmailBrandingModel.findOne).mockReturnValue({
        lean: vi.fn().mockResolvedValue(mockDoc)
      } as any);

      const result = await getBrandingDocument('user123');
      
      expect(result).toEqual(mockDoc);
      expect(EmailBrandingModel.findOne).toHaveBeenCalledWith({ userId: 'user123' });
    });

    it('should return null when document not found', async () => {
      vi.mocked(EmailBrandingModel.findOne).mockReturnValue({
        lean: vi.fn().mockResolvedValue(null)
      } as any);

      const result = await getBrandingDocument('user123');
      expect(result).toBeNull();
    });
  });

  describe('deleteBrandingForUser', () => {
    it('should delete branding for user', async () => {
      vi.mocked(EmailBrandingModel.deleteOne).mockResolvedValue({} as any);

      await deleteBrandingForUser('user123');

      expect(EmailBrandingModel.deleteOne).toHaveBeenCalledWith({ userId: 'user123' });
    });

    it('should handle deletion of non-existent user', async () => {
      vi.mocked(EmailBrandingModel.deleteOne).mockResolvedValue({ deletedCount: 0 } as any);

      await deleteBrandingForUser('nonexistent');

      expect(EmailBrandingModel.deleteOne).toHaveBeenCalledWith({ userId: 'nonexistent' });
    });
  });
});
