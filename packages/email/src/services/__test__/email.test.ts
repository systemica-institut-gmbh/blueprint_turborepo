import { describe, it, expect, beforeEach, afterEach, mock } from 'bun:test';
import type { BrandingOverrides } from '../../interfaces';

// Mock dependencies at the top level
const mockRenderEmailTemplate = mock(() => Promise.resolve({ 
  html: '<p>Rendered HTML</p>', 
  text: 'Rendered Text' 
}));
const mockSendEmailProcessor = mock<(transport: any, mailParams: any) => Promise<string>>(() => Promise.resolve('test-message-id-123'));
const mockGetBrandingForUser = mock<(userId?: string) => Promise<BrandingOverrides | null>>(() => Promise.resolve(null));
const mockCreateTransport = mock(() => ({}));

// Use mock.module to replace the actual implementations
mock.module('../../processors/renderEmailTemplate', () => ({ renderEmailTemplate: mockRenderEmailTemplate }));
mock.module('../../processors/sendEmail', () => ({ sendEmailProcessor: mockSendEmailProcessor }));
mock.module('../branding', () => ({ getBrandingForUser: mockGetBrandingForUser }));
mock.module('../../processors/createTransporter', () => ({ createTransport: mockCreateTransport }));

let sendMailWithAttachments: (args: any) => Promise<string>;

// Mock global fetch
let originalFetch: typeof globalThis.fetch;
let originalSetTimeout: typeof globalThis.setTimeout;
beforeEach(async () => {
  originalFetch = globalThis.fetch;
  globalThis.fetch = mock(async () => ({ ok: true, status: 200, arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) }) as Response) as any;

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
  const mod = await import(`../email?test=${Date.now()}`);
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

      await sendMailWithAttachments(params as any);

      expect(mockSendEmailProcessor).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ html: '<p>Hello</p>' })
      );
    });

    it('should use user branding when available', async () => {
      const mockBranding: BrandingOverrides = {
        senderFooterName: 'Test Company',
      };
      
      mockGetBrandingForUser.mockResolvedValue(mockBranding);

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

      await sendMailWithAttachments(params as any);

      expect(mockGetBrandingForUser).toHaveBeenCalledWith('user123');
      expect(mockRenderEmailTemplate).toHaveBeenCalledWith(
        expect.any(Object),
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

      await sendMailWithAttachments(params as any);
      
      expect(globalThis.fetch).toHaveBeenCalledWith(
        'https://example.com/test.pdf', 
        expect.objectContaining({ method: 'HEAD' })
      );
    });

    it('should handle 405 status by retrying with GET', async () => {
      (globalThis.fetch as any).mockImplementation(async (url: string, init?: RequestInit) => {
        if (init?.method === 'HEAD') {
          return { ok: false, status: 405 } as Response;
        }
        return { ok: true, status: 200, arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) } as Response;
      });

      const params = {
        body: {
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test</p>',
          attachments: [{ path: 'https://example.com/file.pdf' }]
        }
      };

      await sendMailWithAttachments(params as any);
      
      expect(globalThis.fetch).toHaveBeenCalledTimes(2);
      expect((globalThis.fetch as any).mock.calls[0][1].method).toBe('HEAD');
      expect((globalThis.fetch as any).mock.calls[1][1].method).toBe('GET');
    });

    it('should throw error for unreachable attachment URLs', async () => {
      (globalThis.fetch as any).mockImplementation(async () => {
        return { ok: false, status: 404 } as Response;
      });

      const params = {
        body: {
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test</p>',
          attachments: [{ path: 'https://example.com/nonexistent.pdf' }]
        }
      };

      await expect(sendMailWithAttachments(params as any)).rejects.toThrow('Unreachable attachment URL(s): https://example.com/nonexistent.pdf (status 404)');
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

      await expect(sendMailWithAttachments(params as any)).rejects.toThrow('Unreachable attachment URL(s): https://example.com/fail.pdf (status 0)');
    });

    it('should handle no userId provided', async () => {
      const params = {
        body: { to: 'test@example.com', subject: 'Test', html: '<p>Hi</p>' }
      };
      await sendMailWithAttachments(params as any);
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

      expect(result).toBe('test-message-id-123');
      expect(mockSendEmailProcessor).toHaveBeenCalledTimes(2);
    });

    it('should throw error after max retry attempts', async () => {
      const transientErr = Object.assign(new Error('503 Service Unavailable'), { statusCode: 503 });
      mockSendEmailProcessor.mockRejectedValue(transientErr);

      const params = { body: { to: 'test@example.com', subject: 'Retry Fail Test', html: '<p>Test</p>' } };

      await expect(sendMailWithAttachments(params as any)).rejects.toThrow('503 Service Unavailable');
      expect(mockSendEmailProcessor).toHaveBeenCalledTimes(3); // maxAttempts = 3
    });

    it('should throw non-transient errors immediately', async () => {
      mockSendEmailProcessor.mockRejectedValueOnce(new Error('Invalid credentials'));

      const params = { body: { to: 'test@example.com', subject: 'Fail Fast', html: '<p>Test</p>' } };

      await expect(sendMailWithAttachments(params as any)).rejects.toThrow('Invalid credentials');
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
      expect(logOutput).toContain('[Email] Incoming attachments');

      // Cleanup
      console.info = originalConsoleInfo;
    });
  });
});

