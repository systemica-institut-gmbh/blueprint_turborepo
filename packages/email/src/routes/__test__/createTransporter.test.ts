import { describe, it, expect, beforeEach, beforeAll, mock } from 'bun:test';
import type { BrandingData } from '../../interfaces';

// 1. First, set up the nodemailer mock before any imports

// Create a mock transport object
const mockTransport = {
  use: mock().mockReturnThis(),
  verify: mock().mockResolvedValue(true),
  sendMail: mock().mockResolvedValue({ messageId: 'test-message-id' }),
} as unknown as import('nodemailer').Transporter;

// Mock nodemailer's createTransport
const mockCreateTransport = mock((options: TransportOptions): typeof mockTransport => {
  return mockTransport;
});

// Set up nodemailer mock
const nodemailer = {
  createTransport: mockCreateTransport,
  default: {
    createTransport: mockCreateTransport,
  },
};

// Mock the nodemailer module before any imports that use it
mock.module('nodemailer', () => nodemailer);

// Mock the config module
const mockGetConfig = mock(() => ({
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
}));

const mockSetCustomBranding = mock<typeof import('../../configs').setCustomBranding>();
const mockClearCustomBranding = mock<typeof import('../../configs').clearCustomBranding>();

// Mock the configs module
mock.module('../../configs', () => ({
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
  const module = await import('../../processors/createTransporter');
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
    servername: string;
  };
}

describe('createTransport', () => {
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

  beforeEach(() => {
    // Reset the singleton transporter to ensure a clean state for each test
    resetTransporter();

    // Reset all mocks
    mockGetConfig.mockClear();
    mockCreateTransport.mockClear();
    mockSetCustomBranding.mockClear();
    mockClearCustomBranding.mockClear();
    
    // Reset default mock implementation
    mockGetConfig.mockImplementation(() => ({ ...defaultConfig }));
  });

  it('should create a transporter with correct options', async () => {
    // Reset mock calls before test
    mockCreateTransport.mockClear();
    
    // Act
    const transporter = createTransport();

    // Assert
    expect(transporter).toBeDefined();
    
    // Get the mock call arguments with proper type assertion
    const calls = mockCreateTransport.mock.calls as Array<[TransportOptions]>;
    expect(calls.length).toBe(1);
    
    const [firstCall] = calls;
    if (!firstCall?.[0]) {
      throw new Error('Expected mock to have been called with transport options');
    }
    
    const [transportOptions] = firstCall;
    expect(transportOptions).toBeDefined();

    // Verify transport options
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
        servername: defaultConfig.emailHost,
      },
    });
  });

  describe('validation', () => {
    it('should validate required config fields', () => {
      const testCases = [
        {
          config: {
            emailHost: '',
            emailPort: '',
            emailUser: '',
            emailPassword: '',
            emailFrom: '',
          },
          expectedError: 'Email configuration is not properly set',
        },
      ];

      for (const { config, expectedError } of testCases) {
        mockGetConfig.mockImplementationOnce(() => ({
          ...defaultConfig,
          ...config,
        }));

        expect(() => createTransport()).toThrow(expectedError);
      }
    });

    it('should validate email format', () => {
      const invalidEmails = [
        'plainaddress',
        '@missingusername.com',
        'user@.com',
        'user@domain',
        'user@domain.',
      ];

      for (const email of invalidEmails) {
        mockGetConfig.mockImplementationOnce(() => ({
          ...defaultConfig,
          emailFrom: email,
        }));

        expect(() => createTransport()).toThrow(
          'Invalid from email address in configuration',
        );
      }
    });
  });

  it('should handle branding options', () => {
    const branding: BrandingData = {
      logoSrc: 'logo.png',
      logoHref: 'https://example.com/logo.png',
    };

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
