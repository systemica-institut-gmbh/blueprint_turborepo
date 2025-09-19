// Set up mocks before any imports
import { describe, it, expect, beforeEach, beforeAll, mock } from 'bun:test';
import type { brandingData } from '../src/interfaces';

// Default config for tests
const defaultConfig = {
  emailHost: 'smtp.example.com',
  emailPort: '587',
  emailUser: 'user',
  emailPassword: 'password',
  emailFrom: 'from@example.com',
  secure: false,
  pool: false,
  maxConnections: 5,
  maxMessages: 100,
  rateDelta: 1000,
  rateLimit: 5,
  connectionTimeout: 30000,
  greetingTimeout: 30000,
  socketTimeout: 30000,
  rejectUnauthorized: true,
  tlsMinVersion: 'TLSv1.2',
  htmlToTextOptions: { wordwrap: 120 },
};

// Create a mock transport object
const mockTransport = {
  use: mock(() => mockTransport),
  verify: mock(() => Promise.resolve(true)),
  sendMail: mock(() => Promise.resolve({ messageId: 'test-message-id' })),
} as unknown as import('nodemailer').Transporter;

// Mock nodemailer's createTransport
const mockCreateTransport = mock(() => mockTransport) as any;

// Mock the nodemailer module
mock.module('nodemailer', () => ({
  createTransport: mockCreateTransport,
  default: {
    createTransport: mockCreateTransport,
  },
}));

// Mock the configs module
const mockGetConfig = mock(() => ({ ...defaultConfig }));
const mockSetCustomBranding = mock();
const mockClearCustomBranding = mock();

mock.module('../src/configs/config', () => ({
  __esModule: true,
  getConfig: mockGetConfig,
  setCustomBranding: mockSetCustomBranding,
  clearCustomBranding: mockClearCustomBranding,
  default: {
    getConfig: mockGetConfig,
    setCustomBranding: mockSetCustomBranding,
    clearCustomBranding: mockClearCustomBranding,
  },
}));

// Now import the module after all mocks are set up
let createTransport: any;
let resetTransporter: any;

beforeAll(async () => {
  // Import the module dynamically after mocks are set up
  const module = await import('../src/processors/createTransporter');
  createTransport = module.createTransport;
  resetTransporter = module.resetTransporter;
});

interface TransportOptions {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
  pool: boolean;
  maxConnections: number;
  maxMessages: number;
  rateDelta: number;
  rateLimit: number;
  connectionTimeout: number;
  greetingTimeout: number;
  socketTimeout: number;
  tls: {
    minVersion: string;
    rejectUnauthorized: boolean;
  };
}

describe('createTransport', () => {
  beforeEach(() => {
    // Reset the singleton transporter to ensure a clean state for each test
    resetTransporter();

    // Reset all mocks
    mockGetConfig.mockClear();
    mockCreateTransport.mockClear();
    mockSetCustomBranding.mockClear();
    mockClearCustomBranding.mockClear();
    mockTransport.use.mockClear();
    mockTransport.verify.mockClear();
    mockTransport.sendMail.mockClear();
    
    // Reset default mock implementation
    mockGetConfig.mockImplementation(() => ({ ...defaultConfig }));
    mockTransport.verify.mockImplementation(() => Promise.resolve(true));
    mockTransport.sendMail.mockImplementation(() => Promise.resolve({ messageId: 'test-message-id' }));
    mockCreateTransport.mockImplementation(() => mockTransport);
  });

  it('should create a transporter with correct options', () => {
    // Reset the config to ensure we're using the default
    mockGetConfig.mockImplementation(() => ({ ...defaultConfig }));
    
    const transporter = createTransport();

    expect(transporter).toBeDefined();
    expect(mockCreateTransport).toHaveBeenCalled();
    
    // Get the actual options passed to createTransport
    const calls = mockCreateTransport.mock.calls;
    expect(calls.length).toBeGreaterThan(0);
    
    const call = calls[0]!; // Non-null assertion since we've checked length > 0
    expect(call).toBeDefined();
    
    const transportOptions = call[0];
    expect(transportOptions).toBeDefined();
    
    // Verify the transport options
    expect(transportOptions).toMatchObject({
      host: defaultConfig.emailHost,
      port: Number(defaultConfig.emailPort),
      secure: defaultConfig.secure,
      auth: {
        user: defaultConfig.emailUser,
        pass: defaultConfig.emailPassword,
      },
      pool: defaultConfig.pool,
      maxConnections: defaultConfig.maxConnections,
      maxMessages: defaultConfig.maxMessages,
      rateDelta: defaultConfig.rateDelta,
      rateLimit: defaultConfig.rateLimit,
      connectionTimeout: defaultConfig.connectionTimeout,
      greetingTimeout: defaultConfig.greetingTimeout,
      socketTimeout: defaultConfig.socketTimeout,
      tls: {
        minVersion: defaultConfig.tlsMinVersion,
        rejectUnauthorized: defaultConfig.rejectUnauthorized,
      },
    });
  });

  describe('validation', () => {
    it('should validate required config fields', () => {
      // Test missing required fields
      const testConfig = { ...defaultConfig, emailHost: '', emailPort: '', emailUser: '', emailPassword: '' };
      
      // Mock getConfig to return our test config
      mockGetConfig.mockImplementationOnce(() => testConfig);

      expect(() => createTransport()).toThrow('Email configuration is not properly set.');
    });

    it('should validate email format', () => {
      const invalidEmails = ['invalid-email', 'missing@', '@missing-username.com'];

      invalidEmails.forEach((email) => {
        // Create a new config object for each test case
        const testConfig = { ...defaultConfig, emailFrom: email };
        
        // Mock getConfig to return our test config
        mockGetConfig.mockImplementationOnce(() => testConfig);

        expect(() => createTransport()).toThrow('Invalid from email address in configuration.');
      });
    });
  });

  it('should handle branding options', () => {
    const branding: brandingData = {
      logoSrc: 'logo.png',
      logoHref: 'https://example.com/logo.png',
    };

    // Reset mocks before testing
    mockSetCustomBranding.mockClear();
    mockClearCustomBranding.mockClear();
    mockCreateTransport.mockClear();

    // Test with branding
    createTransport(branding);
    
    // Verify branding was set and no clear was called
    expect(mockSetCustomBranding).toHaveBeenCalledWith(branding);
    expect(mockClearCustomBranding).not.toHaveBeenCalled();
    expect(mockCreateTransport).toHaveBeenCalled();

    // Reset mocks for next test case
    mockSetCustomBranding.mockClear();
    mockClearCustomBranding.mockClear();
    mockCreateTransport.mockClear();
    
    // Test without branding (should clear any existing branding)
    createTransport();
    
    // Verify clear was called and no set was called
    expect(mockClearCustomBranding).toHaveBeenCalled();
    expect(mockSetCustomBranding).not.toHaveBeenCalled();
    
    // Reset mocks for the next test case
    mockClearCustomBranding.mockClear();
    mockSetCustomBranding.mockClear();
    
    // Test with branding
    createTransport(branding);
    expect(mockSetCustomBranding).toHaveBeenCalledWith(branding);
    expect(mockClearCustomBranding).not.toHaveBeenCalled();

    // Reset mocks
    mockSetCustomBranding.mockClear();
    mockClearCustomBranding.mockClear();

    // Test with null branding
    createTransport(null);
    expect(mockClearCustomBranding).toHaveBeenCalled();
    expect(mockSetCustomBranding).not.toHaveBeenCalled();
  });
});
