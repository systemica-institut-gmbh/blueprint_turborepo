import { describe, it, expect, beforeEach, vi } from 'vitest';
import { sendMailWithAttachments } from '../sendMailService';
import { renderEmailTemplate } from '../../processors/renderEmailTemplate';
import { sendEmailProcessor } from '../../processors/sendEmail';
import { createTransport } from '../../processors/createTransporter';
import { getBrandingForUser } from '../branding';

// Mock all dependencies
vi.mock('../../processors/renderEmailTemplate');
vi.mock('../../processors/sendEmail');
vi.mock('../../processors/createTransporter');
vi.mock('../branding');

// Mock fetch globally
global.fetch = vi.fn();

describe('SendMailService', () => {
  const mockTransporter = {
    transporter: {
      sendMail: vi.fn().mockResolvedValue({ messageId: 'test-message-id' })
    }
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getBrandingForUser).mockResolvedValue(null);
    vi.mocked(createTransport).mockReturnValue(mockTransporter as any);
    vi.mocked(sendEmailProcessor).mockResolvedValue('message-id-123');
    
    // Reset environment variables
    delete process.env.SMTP_DEBUG;
  });

  describe('sendMailWithAttachments', () => {
    it('should send email with basic html content', async () => {
      const params = {
        userId: 'user123',
        body: {
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test HTML</p>',
          text: 'Test text'
        }
      };

      await sendMailWithAttachments(params);

      expect(getBrandingForUser).toHaveBeenCalledWith('user123');
      expect(createTransport).toHaveBeenCalledWith(undefined);
      expect(sendEmailProcessor).toHaveBeenCalledWith(
        expect.objectContaining({
          transporter: expect.objectContaining({
            sendMail: expect.any(Function)
          })
        }), 
        expect.objectContaining({
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test HTML</p>',
          text: 'Test text',
          attachments: undefined,
          headers: undefined,
          ics: undefined,
          messageId: undefined
        })
      );
    });


    it('should use user branding when available', async () => {
      const mockBranding = { logoSrc: 'user-logo.png' };
      vi.mocked(getBrandingForUser).mockResolvedValue(mockBranding);
      vi.mocked(renderEmailTemplate).mockResolvedValue({ 
        html: '<p>Test</p>', 
        text: 'Test',
        inline: [] 
      });

      const params = {
        userId: 'user123',
        body: {
          to: 'test@example.com',
          subject: 'Test Subject',
          template: {
            contentFileName: 'test.html'
          }
        }
      };

      await sendMailWithAttachments(params);

      expect(renderEmailTemplate).toHaveBeenCalledWith(
        expect.any(Object),
        { brandingOverrides: mockBranding }
      );
      expect(createTransport).toHaveBeenCalledWith(mockBranding);
    });

    it('should validate remote attachment URLs', async () => {
      vi.mocked(fetch).mockResolvedValue({
        ok: true,
        status: 200
      } as Response);

      const params = {
        userId: 'user123',
        body: {
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test</p>',
          attachments: [
            { path: 'https://example.com/file.pdf' }
          ]
        }
      };

      await sendMailWithAttachments(params);

      expect(fetch).toHaveBeenCalledWith('https://example.com/file.pdf', {
        method: 'HEAD',
        redirect: 'follow'
      });
    });

    it('should handle 405 status by retrying with GET', async () => {
      vi.mocked(fetch)
        .mockResolvedValueOnce({
          ok: false,
          status: 405
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          status: 200
        } as Response);

      const params = {
        userId: 'user123',
        body: {
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test</p>',
          attachments: [
            { path: 'https://example.com/file.pdf' }
          ]
        }
      };

      await sendMailWithAttachments(params);

      expect(fetch).toHaveBeenCalledTimes(2);
      expect(fetch).toHaveBeenNthCalledWith(2, 'https://example.com/file.pdf', {
        method: 'GET',
        redirect: 'follow'
      });
    });

    it('should throw error for unreachable attachment URLs', async () => {
      vi.mocked(fetch).mockResolvedValue({
        ok: false,
        status: 404
      } as Response);

      const params = {
        userId: 'user123',
        body: {
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test</p>',
          attachments: [
            { path: 'https://example.com/nonexistent.pdf' }
          ]
        }
      };

      await expect(sendMailWithAttachments(params)).rejects.toThrow(
        'Unreachable attachment URL(s): https://example.com/nonexistent.pdf (status 404)'
      );
    });

    it('should handle fetch errors gracefully', async () => {
      vi.mocked(fetch).mockRejectedValue(new Error('Network error'));

      const params = {
        userId: 'user123',
        body: {
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test</p>',
          attachments: [
            { path: 'https://example.com/file.pdf' }
          ]
        }
      };

      await expect(sendMailWithAttachments(params)).rejects.toThrow(
        'Unreachable attachment URL(s): https://example.com/file.pdf (status 0)'
      );
    });

    it('should include optional email fields when provided', async () => {
      const params = {
        userId: 'user123',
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

      await sendMailWithAttachments(params);

      expect(sendEmailProcessor).toHaveBeenCalledWith(
        expect.objectContaining({
          transporter: expect.objectContaining({
            sendMail: expect.any(Function)
          })
        }),
        expect.objectContaining({
          to: 'test@example.com',
          cc: 'cc@example.com',
          bcc: 'bcc@example.com',
          replyTo: 'reply@example.com',
          senderName: 'Test Sender',
          headers: { 'X-Custom': 'value' },
          ics: 'calendar data',
          html: '<p>Test</p>',
          subject: 'Test Subject'
        })
      );
    });

    it('should retry on rate limit errors', async () => {
      vi.mocked(sendEmailProcessor)
        .mockRejectedValueOnce(new Error('452 Rate limit exceeded'))
        .mockResolvedValueOnce('message-id-123');

      // Mock setTimeout to avoid actual delays in tests
      vi.spyOn(global, 'setTimeout').mockImplementation((fn: any) => {
        fn();
        return {} as any;
      });

      const params = {
        userId: 'user123',
        body: {
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test</p>'
        }
      };

      const result = await sendMailWithAttachments(params);

      expect(result).toBe('message-id-123');
      expect(sendEmailProcessor).toHaveBeenCalledTimes(2);
    });

    it('should throw error after max retry attempts', async () => {
      const rateLimitError = new Error('452 Rate limit exceeded');
      vi.mocked(sendEmailProcessor).mockRejectedValue(rateLimitError);

      vi.spyOn(global, 'setTimeout').mockImplementation((fn: any) => {
        fn();
        return {} as any;
      });

      const params = {
        userId: 'user123',
        body: {
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test</p>'
        }
      };

      await expect(sendMailWithAttachments(params)).rejects.toThrow('452 Rate limit exceeded');
      expect(sendEmailProcessor).toHaveBeenCalledTimes(3); // maxAttempts = 3
    });

    it('should throw non-rate-limit errors immediately', async () => {
      const otherError = new Error('SMTP connection failed');
      vi.mocked(sendEmailProcessor).mockRejectedValue(otherError);

      const params = {
        userId: 'user123',
        body: {
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test</p>'
        }
      };

      await expect(sendMailWithAttachments(params)).rejects.toThrow('SMTP connection failed');
      expect(sendEmailProcessor).toHaveBeenCalledTimes(1);
    });

    it('should log debug information when SMTP_DEBUG is enabled', async () => {
      process.env.SMTP_DEBUG = 'true';
      const consoleSpy = vi.spyOn(console, 'info').mockImplementation(() => {});

      const params = {
        userId: 'user123',
        body: {
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test</p>',
          attachments: [{ filename: 'test.pdf' }]
        }
      };

      await sendMailWithAttachments(params);

      // Check that debug logging occurred
      expect(consoleSpy).toHaveBeenCalledWith(
        '[Email] Incoming attachments (raw):',
        1,
        expect.any(Array)
      );
      expect(consoleSpy).toHaveBeenCalledWith(
        '[Email] mailParams.attachments:',
        1,
        expect.any(Array)
      );
      expect(consoleSpy).toHaveBeenCalledWith(
        '[Email] Final mailParams.from:',
        undefined
      );
    });

    it('should handle no userId provided', async () => {
      const params = {
        body: {
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test</p>'
        }
      };

      await sendMailWithAttachments(params);

      expect(getBrandingForUser).toHaveBeenCalledWith(undefined);
      expect(createTransport).toHaveBeenCalledWith(undefined);
      expect(sendEmailProcessor).toHaveBeenCalledWith(
        expect.objectContaining({
          transporter: expect.objectContaining({
            sendMail: expect.any(Function)
          })
        }),
        expect.objectContaining({
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test</p>'
        })
      );
    });
  });
});
