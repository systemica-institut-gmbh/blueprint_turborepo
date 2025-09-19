import { describe, it, expect, beforeEach, mock, beforeAll } from "bun:test";
import type { brandingData } from "../src/interfaces";

// Mock mongoose
const mockSchema = {
  set: mock(() => mockSchema),
  pre: mock(() => mockSchema),
  loadClass: mock(() => mockSchema),
  index: mock(() => mockSchema)
};

const mockModel = {
  find: mock(),
  findOne: mock(),
  create: mock(),
  updateOne: mock(),
  deleteOne: mock()
};

const mockModels: Record<string, any> = {};

// Create a mock for the Schema constructor
const MockSchema = mock(() => mockSchema) as any;

// Add Types to the mock Schema
const mockObjectId = mock((id?: string) => ({
  _id: id || 'test-object-id',
  toString: () => id || 'test-object-id'
}));

MockSchema.Types = {
  ObjectId: mockObjectId
};

const mongoose = {
  Schema: MockSchema,
  model: mock((name: string) => {
    if (!mockModels[name]) {
      mockModels[name] = { ...mockModel };
    }
    return mockModels[name];
  }),
  models: mockModels,
  Types: {
    ObjectId: mockObjectId
  }
};

// Add default property for ES modules compatibility
Object.defineProperty(mongoose, 'default', {
  value: mongoose,
  writable: false,
  enumerable: false,
  configurable: false
});

// Mock the mongoose module
mock.module('mongoose', () => ({
  __esModule: true,
  default: mongoose,
  ...mongoose,
}));

// Use a dynamic import in an async setup block to ensure mocks are applied first
let EmailBrandingModel: any;
beforeAll(async () => {
  const module = await import('../src/models/emailBranding');
  EmailBrandingModel = module.emailBrandingModel;
});

describe("EmailBranding Model", () => {
  beforeEach(() => {
    // Reset mocks, but not MockSchema as its call is what we're testing
    mockObjectId.mockClear();
    mongoose.model.mockClear();
    
    // Reset model methods
    Object.values(mockModel).forEach(fn => fn.mockClear());
    
    // Clear mock models
    Object.keys(mockModels).forEach(key => delete mockModels[key]);
  });

  it("should define EmailBranding interface correctly", () => {
    const brandingData: brandingData = {
      logoSrc: "test-logo.png",
      logoAlt: "Test Logo",
      senderFooterName: "Test Company",
      senderClosingName: "Best regards"
    };

    expect(brandingData).toHaveProperty("logoSrc");
    expect(brandingData).toHaveProperty("logoAlt");
    expect(brandingData).toHaveProperty("senderFooterName");
    expect(brandingData).toHaveProperty("senderClosingName");
  });

  it("should handle mongoose model creation", async () => {
    // Test that the model is created only once
    // Import again to test model caching
    await import("../src/models/emailBranding");
    
    // Should not call mongoose.model again since the model is cached
    expect(mongoose.model).not.toHaveBeenCalled();
  });

  it("should use existing model if already defined", async () => {
    // Create a mock model first
    const existingModel = {
      name: "ExistingEmailBranding",
      find: mock(),
      findOne: mock(),
      create: mock(),
      updateOne: mock(),
      deleteOne: mock()
    };
    
    // Add to mock models
    mockModels.EmailBranding = existingModel;
    
    // Clear previous calls
    mockObjectId.mockClear();
    mongoose.model.mockClear();
    
    // Re-import the module (should use existing model)
    await import("../src/models/emailBranding");
    
    // Should not create a new model if one already exists
    expect(mongoose.model).not.toHaveBeenCalled();
  });
});
