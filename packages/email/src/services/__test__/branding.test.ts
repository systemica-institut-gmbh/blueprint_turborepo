import { describe, it, expect, beforeEach, mock } from 'bun:test';
import { Types } from 'mongoose';

// Mock the EmailBrandingModel using mock.module
const mockFindOne = mock(() => ({ lean: mock(() => Promise.resolve(null)) }));
const mockUpdateOne = mock(() => Promise.resolve({ matchedCount: 1, modifiedCount: 1 }));
const mockDeleteOne = mock(() => Promise.resolve({ deletedCount: 1 }));

mock.module('../../models/EmailBranding', () => ({
  EmailBrandingModel: {
    findOne: mockFindOne,
    updateOne: mockUpdateOne,
    deleteOne: mockDeleteOne,
  },
}));

// Will be assigned in beforeEach via dynamic import (cache-busted) to avoid cross-file module cache interference
let getBrandingForUser: typeof import('../branding').getBrandingForUser;
let upsertBrandingForUser: typeof import('../branding').upsertBrandingForUser;
let getBrandingDocument: typeof import('../branding').getBrandingDocument;
let deleteBrandingForUser: typeof import('../branding').deleteBrandingForUser;

describe('Branding Service', () => {
  beforeEach(async () => {
    mockFindOne.mockClear();
    mockUpdateOne.mockClear();
    mockDeleteOne.mockClear();

    // Cache-bust the service import to avoid cross-file module cache interference
    const mod = await import(`../branding?test=${Date.now()}`);
    getBrandingForUser = mod.getBrandingForUser;
    upsertBrandingForUser = mod.upsertBrandingForUser;
    getBrandingDocument = mod.getBrandingDocument;
    deleteBrandingForUser = mod.deleteBrandingForUser;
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
      // Configure the mock for this specific test
      mockFindOne.mockReturnValueOnce({ lean: mock().mockResolvedValueOnce(null) } as any);

      const result = await getBrandingForUser('user123');
      expect(result).toBeNull();
      expect(mockFindOne).toHaveBeenCalledWith({ userId: 'user123' });
    });

    it('should return branding data without metadata fields', async () => {
      const mockDoc = {
        _id: new Types.ObjectId(),
        userId: 'user123',
        logoSrc: 'logo.png',
        logoHref: 'https://example.com',
        logoAlt: 'Logo',
        senderFooterName: 'Company Name',
        createdAt: new Date(),
        updatedAt: new Date(),
        __v: 0
      };

      // Configure the mock for this specific test
      mockFindOne.mockReturnValueOnce({ lean: mock().mockResolvedValueOnce(mockDoc) } as any);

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
    it('should upsert branding data for user with correct query and options', async () => {
      const userId = 'user123';
      const brandingData = {
        logoSrc: 'new-logo.png',
        logoHref: 'https://newsite.com',
        senderFooterName: 'New Company'
      };

      await upsertBrandingForUser(userId, brandingData);

      expect(mockUpdateOne).toHaveBeenCalledWith(
        { userId },
        {
          $set: brandingData,
          $setOnInsert: { userId }
        },
        { upsert: true }
      );
    });

    it('should handle empty branding data object', async () => {
      const userId = 'user123';
      const brandingData = {} as any;

      await upsertBrandingForUser(userId, brandingData);

      expect(mockUpdateOne).toHaveBeenCalledWith(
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
    it('should return full branding document when found', async () => {
      const mockDoc = {
        _id: new Types.ObjectId(),
        userId: 'user123',
        logoSrc: 'logo.png',
        createdAt: new Date(),
        updatedAt: new Date(),
        __v: 0
      };

      mockFindOne.mockReturnValueOnce({ lean: mock().mockResolvedValueOnce(mockDoc) } as any);

      const result = await getBrandingDocument('user123');
      expect(result).toEqual(mockDoc);
      expect(mockFindOne).toHaveBeenCalledWith({ userId: 'user123' });
    });

    it('should return null when document not found', async () => {
      mockFindOne.mockReturnValueOnce({ lean: mock().mockResolvedValueOnce(null) } as any);

      const result = await getBrandingDocument('user123');
      expect(result).toBeNull();
      expect(mockFindOne).toHaveBeenCalledWith({ userId: 'user123' });
    });
  });

  describe('deleteBrandingForUser', () => {
    it('should delete branding for user', async () => {
      const userId = 'user123';
      await deleteBrandingForUser(userId);
      expect(mockDeleteOne).toHaveBeenCalledWith({ userId });
    });

    it('should handle deletion for non-existent user id (still calls deleteOne)', async () => {
      const userId = 'nonexistent';
      await deleteBrandingForUser(userId);
      expect(mockDeleteOne).toHaveBeenCalledWith({ userId });
    });
  });
});
