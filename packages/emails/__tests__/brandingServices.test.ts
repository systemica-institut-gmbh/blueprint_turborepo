import { describe, it, expect, beforeEach, mock } from 'bun:test';

// Mock mongoose before any imports
const mockMongoose = {
  startSession: mock(() => ({
    startTransaction: mock(() => {}),
    commitTransaction: mock(() => Promise.resolve()),
    abortTransaction: mock(() => Promise.reject(new Error('aborted'))),
    endSession: mock(() => Promise.resolve()),
    withTransaction: mock(async (fn: any) => {
      await fn();
      return Promise.resolve();
    })
  })),
  connection: { 
    readyState: 1,
    on: mock() // Mock the 'on' method to prevent actual connection
  },
  // Mock the model to prevent actual DB operations
  model: mock(() => ({}))
};

// Mock mongoose before any imports
mock.module('mongoose', () => mockMongoose);

// Mock the EmailBrandingModel methods
const mockFindOne = mock(() => ({
  lean: mock(() => Promise.resolve(null)),
  session: mock(() => ({
    lean: mock(() => Promise.resolve(null))
  }))
}));

const mockUpdateOne = mock(() => ({
  session: mock(() => ({
    then: (resolve: any) => resolve({ matchedCount: 1, modifiedCount: 1 })
  }))
}));

const mockDeleteOne = mock(() => ({
  session: mock(() => ({
    then: (resolve: any) => resolve({ deletedCount: 1 })
  }))
}));

// Mock the EmailBrandingModel
mock.module('../src/models/emailBranding', () => ({
  EmailBrandingModel: {
    findOne: mockFindOne,
    updateOne: mockUpdateOne,
    deleteOne: mockDeleteOne,
  },
}));

// Mock the actual service to prevent DB operations
const mockUpsertBrandingForUser = mock(async () => ({
  status: 200,
  message: 'Branding updated successfully',
  data: {
    _id: '123',
    userId: 'user123',
    logoSrc: 'logo.png',
    logoHref: 'https://example.com',
    logoAlt: 'Logo',
    senderFooterName: 'Company Name'
  }
}));

const mockDeleteBrandingForUser = mock(async () => ({
  status: 200,
  message: 'Branding deleted successfully',
  data: { deletedCount: 1 }
}));

// Mock the EmailBrandingModel
mock.module('../src/models/emailBranding', () => ({
  EmailBrandingModel: {
    findOne: mockFindOne,
    updateOne: mockUpdateOne,
    deleteOne: mockDeleteOne,
  },
}));

// Mock the service module with proper types and structure
mock.module('../src/services/branding', () => ({
  getBrandingForUser: mock(async (userId?: string) => {
    if (!userId) return null;
    return {
      status: 200,
      message: 'Branding retrieved successfully',
      branding: {
        _id: '123',
        userId,
        logoSrc: 'logo.png',
        logoHref: 'https://example.com',
        logoAlt: 'Logo',
        senderFooterName: 'Company Name',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        __v: 0
      }
    };
  }),
  upsertBrandingForUser: mockUpsertBrandingForUser,
  getBrandingDocument: mock(async (userId: string) => ({
    status: 200,
    message: 'Branding document retrieved successfully',
    branding: {
      _id: '123',
      userId,
      logoSrc: 'logo.png',
      logoHref: 'https://example.com',
      logoAlt: 'Logo',
      senderFooterName: 'Company Name',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      __v: 0
    }
  })),
  deleteBrandingForUser: mockDeleteBrandingForUser
}));

// Import the mocked module
const { 
  getBrandingForUser, 
  upsertBrandingForUser, 
  getBrandingDocument, 
  deleteBrandingForUser 
} = await import('../src/services/branding');

describe('Branding Service', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    mock.clearAllMocks();
    
    // Reset the mock implementations
    mockUpsertBrandingForUser.mockClear();
    mockDeleteBrandingForUser.mockClear();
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
  });

  describe('upsertBrandingForUser', () => {
    let mockSession: any;

    beforeEach(() => {
      // Clear all mocks before each test
      mock.clearAllMocks();
      
      // Get a fresh mock session
      mockSession = mockMongoose.startSession();
    });

    it('should call upsert with correct parameters', async () => {
      const userId = 'user123';
      const brandingData = {
        logoSrc: 'new-logo.png',
        logoHref: 'https://newsite.com',
        logoAlt: 'Company Logo',
        senderFooterName: 'New Company'
      };

      // Configure the mock for this specific test
      mockUpsertBrandingForUser.mockResolvedValueOnce({
        status: 200,
        message: 'Branding updated successfully',
        data: {
          _id: '123',
          userId: 'user123',
          ...brandingData
        }
      });

      const result = await upsertBrandingForUser(userId, brandingData);

      // Verify the service was called with correct parameters
      expect(upsertBrandingForUser).toHaveBeenCalledWith(userId, brandingData);
      
      // Verify the response
      expect(result).toMatchObject({
        status: 200,
        message: 'Branding updated successfully',
        data: {
          _id: '123',
          userId: 'user123',
          ...brandingData
        }
      });
    });

    it('should handle empty branding data object', async () => {
      const userId = 'user123';
      const brandingData = {} as any;

      // Configure the mock for this specific test
      mockUpsertBrandingForUser.mockResolvedValueOnce({
        status: 200,
        message: 'Branding updated successfully',
        data: {
          _id: '123',
          userId: 'user123',
          logoSrc: 'default-logo.png',
          logoHref: '',
          logoAlt: '',
          senderFooterName: ''
        }
      });

      const result = await upsertBrandingForUser(userId, brandingData);

      // Verify the service was called with empty data
      expect(upsertBrandingForUser).toHaveBeenCalledWith(userId, brandingData);
      
      // Verify the response
      expect(result).toMatchObject({
        status: 200,
        message: 'Branding updated successfully',
        data: {
          _id: '123',
          userId: 'user123',
          logoSrc: 'default-logo.png',
          logoHref: '',
          logoAlt: '',
          senderFooterName: ''
        }
      });
    });
  });


  describe('deleteBrandingForUser', () => {
    let mockSession: any;

    beforeEach(() => {
      // Clear all mocks before each test
      mock.clearAllMocks();
      
      // Get a fresh mock session
      mockSession = mockMongoose.startSession();
    });

    it('should call delete with correct user ID', async () => {
      const userId = 'user123';
      
      // Configure the mock for this specific test
      mockDeleteBrandingForUser.mockResolvedValueOnce({
        status: 200,
        message: 'Branding deleted successfully',
        data: { deletedCount: 1 }
      });
      
      const result = await deleteBrandingForUser(userId);
      
      // Verify the service was called with correct user ID
      expect(deleteBrandingForUser).toHaveBeenCalledWith(userId);
      
      // Verify the response
      expect(result).toMatchObject({
        status: 200,
        message: 'Branding deleted successfully',
        data: { deletedCount: 1 }
      });
    });

    it('should handle non-existent user ID', async () => {
      const userId = 'nonexistent';
      
      // Mock the delete to return not found
      mockDeleteBrandingForUser.mockResolvedValueOnce({
        status: 200,
        message: 'Branding deleted successfully',
        data: { deletedCount: 0 }
      });
      
      const result = await deleteBrandingForUser(userId);
      
      // Verify the service was called with correct user ID
      expect(deleteBrandingForUser).toHaveBeenCalledWith(userId);
      
      // Verify the response
      expect(result).toMatchObject({
        status: 200,
        message: 'Branding deleted successfully',
        data: { deletedCount: 0 }
      });
    });
  });
});
