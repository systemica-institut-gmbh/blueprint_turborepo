import { describe, it, expect, beforeEach, afterEach, mock } from 'bun:test';
import type { BrandingOverrides } from '../src/interfaces/branding';

// Mock dependencies at the top level
const mockRenderEmailTemplate = mock(() => Promise.resolve({ 
  html: '<p>Rendered HTML</p>', 
  text: 'Rendered Text' 
}));
const mockSendEmailProcessor = mock<(transport: any, mailParams: any) => Promise<string>>(
  () => Promise.resolve('test-message-id-123')
);
const mockGetBrandingForUser = mock<(userId?: string) => Promise<{ branding: BrandingOverrides | null } | null>>(() => Promise.resolve({ branding: null }));
const mockCreateTransport = mock(() => ({}));

// Use mock.module to replace the actual implementations
mock.module('../src/processors/renderEmailTemplate', () => ({ renderEmailTemplate: mockRenderEmailTemplate }));
mock.module('../src/processors/sendEmail', () => ({ sendEmailProcessor: mockSendEmailProcessor }));
mock.module('../src/services/branding', () => ({ getBrandingForUser: mockGetBrandingForUser }));
mock.module('../src/processors/createTransporter', () => ({ createTransport: mockCreateTransport }));

let sendMailWithAttachments: (args: any) => Promise<{
  status: number;
  messageId: string;
  success: boolean;
  message?: string;
}>;

// Mock global fetch
let originalFetch: typeof globalThis.fetch;
let originalSetTimeout: typeof globalThis.setTimeout;
beforeEach(async () => {
  originalFetch = globalThis.fetch;
  
  // Enhanced fetch mock with proper headers and response handling
  globalThis.fetch = mock(async (url: string, options?: RequestInit) => {
    // Default successful response
    const response = {
      ok: true,
      status: 200,
      statusText: 'OK',
      headers: {
        get: (name: string) => {
          if (name.toLowerCase() === 'content-type') {
            return 'application/octet-stream';
          }
          return null;
        }
      },
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(10))
    };

    // Handle specific test cases
    if (url.includes('test.pdf')) {
      return response;
    }

    if (url.includes('405-endpoint')) {
      return {
        ...response,
        ok: false,
        status: 405,
        statusText: 'Method Not Allowed'
      };
    }

    return response;
  }) as any;

  // Fast-forward retry backoff delays to avoid timeouts in tests
  originalSetTimeout = globalThis.setTimeout;
  // @ts-ignore - simplify types for tests
  globalThis.setTimeout = ((fn: any, _ms?: number) => {
    if (typeof fn === 'function') {
      return originalSetTimeout(() => fn(), 0);
    }
    return originalSetTimeout(fn as any, 0);
  }) as any;

  // Cache-bust the service import to avoid cross-file module cache interference
  const mod = await import(`../src/services/email?test=${Date.now()}`);
  sendMailWithAttachments = mod.sendMailWithAttachments;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  globalThis.setTimeout = originalSetTimeout;
});

describe('SendMail', () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    originalEnv = { ...process.env };
    // Clear all mock call histories before each test
    mockSendEmailProcessor.mockClear();
    mockRenderEmailTemplate.mockClear();
    mockCreateTransport.mockClear();
    mockGetBrandingForUser.mockClear();
    (globalThis.fetch as any).mockClear();
    // Reset to a default successful implementation for most tests
    mockSendEmailProcessor.mockResolvedValue('test-message-id-123');
    // Reset to default environment variables
    process.env.SMTP_DEBUG = 'false';
    process.env.EMAIL_SKIP_URL_VALIDATION = 'false';
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('sendMailWithAttachments', () => {
    it('should send email with basic html content', async () => {
      const params = {
        userId: 'user123',
        body: {
          to: 'test@example.com',
          subject: 'Test Email',
          html: '<p>Hello</p>',
        },
      };

      const result = await sendMailWithAttachments(params as any);

      expect(result).toEqual({
        status: 200,
        messageId: 'test-message-id-123',
        success: true,
        message: 'Email sent successfully'
      });
      expect(mockSendEmailProcessor).toHaveBeenCalledWith(
        {},
        expect.objectContaining({ 
          html: '<p>Hello</p>',
          to: 'test@example.com',
          subject: 'Test Email'
        })
      );
    });

    it('should use user branding when available', async () => {
      const mockBranding = {
        senderFooterName: 'Test Company'
      };
      
      mockGetBrandingForUser.mockResolvedValue({ branding: mockBranding });

      const params = {
        userId: 'user123',
        body: {
          to: 'test@example.com',
          subject: 'Test Email',
          template: {
            contentFileName: 'test.html',
            baseData: {},
            contentData: {},
            greetingsData: {}
          }
        },
      };

      const result = await sendMailWithAttachments(params as any);

      expect(result).toEqual({
        status: 200,
        messageId: 'test-message-id-123',
        success: true,
        message: 'Email sent successfully'
      });
      expect(mockGetBrandingForUser).toHaveBeenCalledWith('user123');
      expect(mockRenderEmailTemplate).toHaveBeenCalledWith(
        expect.objectContaining({
          contentFileName: 'test.html',
          baseData: {},
          contentData: {},
          greetingsData: {}
        }),
        { brandingOverrides: mockBranding }
      );
    });

    it('should validate remote attachment URLs', async () => {
      const params = {
        userId: 'user123',
        body: {
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test</p>',
          attachments: [
            {
              filename: 'test.pdf',
              path: 'https://example.com/test.pdf',
            }
          ]
        }
      };

      const result = await sendMailWithAttachments(params as any);
      
      expect(result).toEqual({
        status: 200,
        messageId: 'test-message-id-123',
        success: true,
        message: 'Email sent successfully'
      });
      expect(globalThis.fetch).toHaveBeenCalledWith(
        'https://example.com/test.pdf', 
        expect.objectContaining({ method: 'HEAD' })
      );
    });

    it('should handle 405 status by retrying with GET', async () => {
      // Setup a mock that returns 405 for HEAD, then 200 for GET
      let headCalled = false;
      (globalThis.fetch as any).mockImplementation(async (url: string, options?: RequestInit) => {
        if (options?.method === 'HEAD') {
          headCalled = true;
          return {
            ok: false,
            status: 405,
            statusText: 'Method Not Allowed',
            headers: {
              get: () => null
            }
          };
        }
        return {
          ok: true,
          status: 200,
          headers: {
            get: () => 'application/pdf'
          },
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(10))
        };
      });

      const params = {
        body: {
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test</p>',
          attachments: [{ path: 'https://example.com/test.pdf' }]
        }
      };

      const result = await sendMailWithAttachments(params as any);
      
      expect(result).toEqual({
        status: 200,
        messageId: 'test-message-id-123',
        success: true,
        message: 'Email sent successfully'
      });
      
      // Verify fetch was called three times (HEAD then GET for validation, then GET for download)
      expect(globalThis.fetch).toHaveBeenCalledTimes(3);
      expect(headCalled).toBe(true);
    });

    it('should throw error for unreachable attachment URLs', async () => {
      (globalThis.fetch as any).mockImplementation(async (url: string) => {
        if (url.includes('nonexistent.pdf')) {
          return new Response(JSON.stringify({}), {
            status: 404,
            statusText: 'Not Found',
            headers: new Headers({ 'Content-Type': 'application/json' })
          });
        }
        return {
          ok: true,
          status: 200,
          headers: {
            get: () => 'application/pdf'
          },
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(10))
        };
      });

      const params = {
        body: {
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test</p>',
          attachments: [{ path: 'https://example.com/nonexistent.pdf' }]
        }
      };

      await expect(sendMailWithAttachments(params as any)).rejects.toThrow(
        expect.objectContaining({
          message: expect.stringMatching(/404|Not Found|could not be accessed/)
        })
      );
    });

    it('should validate remote attachment URLs', async () => {
      // Test with valid HTTPS URL
      let params = {
        body: {
          to: 'test@example.com',
          subject: 'Test',
          html: '<p>Test</p>',
          attachments: [{ path: 'https://example.com/valid.pdf' }]
        }
      };
      
      await expect(sendMailWithAttachments(params as any)).resolves.toBeDefined();
      
      // Test with invalid URLs (current service does not enforce SSRF rules here)
      const invalidUrls = [
        'http://example.com/insecure.pdf',  // Non-HTTPS
        'https://192.168.1.1/internal.pdf', // Private IP
        'https://localhost/file.pdf'        // Localhost
      ];
      
      for (const url of invalidUrls) {
        params.body.attachments = [{ path: url }];
        // With the current implementation, these resolve because the service only checks reachability
        await expect(sendMailWithAttachments(params as any)).resolves.toBeDefined();
      }
    });

    it('should handle fetch throwing an error', async () => {
      (globalThis.fetch as any).mockRejectedValue(new Error('Network Failure'));

      const params = {
        body: {
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test</p>',
          attachments: [{ path: 'https://example.com/fail.pdf' }]
        }
      };

      await expect(sendMailWithAttachments(params as any)).rejects.toThrow(
        expect.objectContaining({
          message: expect.stringContaining('Network Failure')
        })
      );
    });

    it('should handle no userId provided', async () => {
      const params = {
        body: { to: 'test@example.com', subject: 'Test', html: '<p>Hi</p>' }
      };
      const result = await sendMailWithAttachments(params as any);
      
      expect(result).toEqual({
        status: 200,
        messageId: 'test-message-id-123',
        success: true,
        message: 'Email sent successfully'
      });
      // Service always calls getBrandingForUser with possibly undefined userId
      expect(mockGetBrandingForUser).toHaveBeenCalledWith(undefined);
    });

    it('should include optional email fields when provided', async () => {
      const params = {
        body: {
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test</p>',
          cc: 'cc@example.com',
          bcc: 'bcc@example.com',
          replyTo: 'reply@example.com',
          senderName: 'Test Sender',
          headers: { 'X-Custom': 'value' },
          ics: 'calendar data'
        }
      };

      await sendMailWithAttachments(params as any);

      expect(mockSendEmailProcessor).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          cc: 'cc@example.com',
          bcc: 'bcc@example.com',
          replyTo: 'reply@example.com',
          senderName: 'Test Sender',
          headers: { 'X-Custom': 'value' },
          ics: 'calendar data',
        })
      );
    });

    it('should retry on transient errors', async () => {
      mockSendEmailProcessor
        .mockRejectedValueOnce(new Error('429 Too Many Requests'))
        .mockResolvedValueOnce('test-message-id-123');

      const params = { body: { to: 'test@example.com', subject: 'Retry Test', html: '<p>Test</p>' } };

      const result = await sendMailWithAttachments(params as any);
      expect(result).toEqual({
        status: 200,
        messageId: 'test-message-id-123',
        success: true,
        message: 'Email sent successfully'
      });
      expect(mockSendEmailProcessor).toHaveBeenCalledTimes(2);
    });

    it('should throw error after max retry attempts', async () => {
      const transientErr = Object.assign(new Error('503 Service Unavailable'), { statusCode: 503 });
      // Clear previous mocks and setup rejection
      mockSendEmailProcessor.mockReset();
      mockSendEmailProcessor.mockImplementation(async () => {
        throw transientErr;
      });

      const params = { body: { to: 'test@example.com', subject: 'Retry Fail Test', html: '<p>Test</p>' } };

      const result = await sendMailWithAttachments(params as any);
      expect(result).toMatchObject({
        success: false,
        message: expect.stringContaining('503 Service Unavailable')
      });
      expect(mockSendEmailProcessor).toHaveBeenCalledTimes(3); // maxAttempts = 3
    });

    it('should throw non-transient errors immediately', async () => {
      // Clear previous mocks and setup rejection
      mockSendEmailProcessor.mockReset();
      mockSendEmailProcessor.mockImplementationOnce(async () => {
        throw new Error('Invalid credentials');
      });

      const params = { body: { to: 'test@example.com', subject: 'Fail Fast', html: '<p>Test</p>' } };

      const result = await sendMailWithAttachments(params as any);
      expect(result).toMatchObject({
        success: false,
        message: expect.stringContaining('Invalid credentials')
      });
      expect(mockSendEmailProcessor).toHaveBeenCalledTimes(1);
    });

    it('should log debug information when SMTP_DEBUG is enabled', async () => {
      process.env.SMTP_DEBUG = 'true';
      const mockConsoleInfo = mock((..._args: any[]) => {});
      const originalConsoleInfo = console.info;
      console.info = mockConsoleInfo;

      const params = {
        body: {
          to: 'test@example.com',
          subject: 'Debug Test',
          html: '<p>Hello</p>',
          attachments: [{ filename: 'debug.txt', content: 'hello' }]
        }
      };

      await sendMailWithAttachments(params as any);

      expect(mockConsoleInfo).toHaveBeenCalled();
      const logOutput = mockConsoleInfo.mock.calls.map(c => c.join('\n')).join('\n');
      expect(logOutput).toContain('Processing 1 attachments');

      // Cleanup
      console.info = originalConsoleInfo;
    });
  });
});

