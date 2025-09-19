import { describe, it, expect } from 'bun:test';
import { sendTemplateEmailSchema, sendEmailSchema } from '../src/schemas/sendTemplate';

describe('SendTemplate Schema', () => {
  describe('sendTemplateEmailSchema', () => {
    it('should validate valid template email data', () => {
      const validData = {
        to: 'test@example.com',
        subject: 'Test Subject',
        contentFileName: 'welcome.html',
        baseData: { name: 'John' },
        greetingsData: { greeting: 'Hello' },
        contentData: { message: 'Welcome!' }
      };

      const result = sendTemplateEmailSchema.parse(validData);
      expect(result).toEqual(validData);
    });

    it('should validate with array of email addresses', () => {
      const validData = {
        to: ['test1@example.com', 'test2@example.com'],
        subject: 'Test Subject',
        contentFileName: 'welcome.html'
      };

      const result = sendTemplateEmailSchema.parse(validData);
      expect(result).toEqual(validData);
    });

    it('should validate minimal required fields', () => {
      const minimalData = {
        to: 'test@example.com',
        subject: 'Test',
        contentFileName: 'template.html'
      };

      const result = sendTemplateEmailSchema.parse(minimalData);
      expect(result).toEqual(minimalData);
    });

    it('should reject invalid email address', () => {
      const invalidData = {
        to: 'not-an-email',
        subject: 'Test',
        contentFileName: 'template.html'
      };

      expect(() => sendTemplateEmailSchema.parse(invalidData)).toThrow();
    });

    it('should reject empty subject', () => {
      const invalidData = {
        to: 'test@example.com',
        subject: '',
        contentFileName: 'template.html'
      };

      expect(() => sendTemplateEmailSchema.parse(invalidData)).toThrow();
    });

    it('should reject empty contentFileName', () => {
      const invalidData = {
        to: 'test@example.com',
        subject: 'Test',
        contentFileName: ''
      };

      expect(() => sendTemplateEmailSchema.parse(invalidData)).toThrow();
    });

    it('should reject array with invalid email', () => {
      const invalidData = {
        to: ['test@example.com', 'invalid-email'],
        subject: 'Test',
        contentFileName: 'template.html'
      };

      expect(() => sendTemplateEmailSchema.parse(invalidData)).toThrow();
    });
  });

  describe('sendEmailSchema', () => {
    it('should validate email with template', () => {
      const validData = {
        to: 'test@example.com',
        subject: 'Test Subject',
        template: {
          contentFileName: 'welcome.html',
          baseData: { name: 'John' },
          contentData: { message: 'Welcome!' },
          greetingsData: { greeting: 'Hello' }
        }
      };

      const result = sendEmailSchema.parse(validData);
      expect(result).toEqual(validData);
    });

    it('should validate email with html content', () => {
      const validData = {
        to: 'test@example.com',
        subject: 'Test Subject',
        html: '<p>Hello World</p>'
      };

      const result = sendEmailSchema.parse(validData);
      expect(result).toEqual(validData);
    });

    it('should validate email with text content', () => {
      const validData = {
        to: 'test@example.com',
        subject: 'Test Subject',
        text: 'Hello World'
      };

      const result = sendEmailSchema.parse(validData);
      expect(result).toEqual(validData);
    });

    it('should validate email with both html and text', () => {
      const validData = {
        to: 'test@example.com',
        subject: 'Test Subject',
        html: '<p>Hello World</p>',
        text: 'Hello World'
      };

      const result = sendEmailSchema.parse(validData);
      expect(result).toEqual(validData);
    });

    it('should validate with all optional fields', () => {
      const validData = {
        to: 'test@example.com',
        cc: 'cc@example.com',
        bcc: ['bcc1@example.com', 'bcc2@example.com'],
        replyTo: 'reply@example.com',
        senderName: 'John Doe',
        subject: 'Test Subject',
        html: '<p>Hello</p>',
        text: 'Hello',
        headers: { 'X-Custom': 'value' },
        attachments: [
          {
            filename: 'test.pdf',
            content: 'base64content',
            contentType: 'application/pdf'
          }
        ],
        ics: 'calendar data',
        messageIdSeed: 'seed123'
      };

      const result = sendEmailSchema.parse(validData);
      expect(result).toEqual(validData);
    });

    it('should validate address objects', () => {
      const validData = {
        to: { address: 'test@example.com', name: 'Test User' },
        cc: [
          { address: 'cc1@example.com', name: 'CC User 1' },
          'cc2@example.com'
        ],
        subject: 'Test Subject',
        html: '<p>Hello</p>'
      };

      const result = sendEmailSchema.parse(validData);
      expect(result).toEqual(validData);
    });

    it('should validate attachment with path', () => {
      const validData = {
        to: 'test@example.com',
        subject: 'Test Subject',
        html: '<p>Hello</p>',
        attachments: [
          {
            filename: 'document.pdf',
            path: '/path/to/file.pdf',
            contentType: 'application/pdf',
            contentDisposition: 'attachment' as const
          }
        ]
      };

      const result = sendEmailSchema.parse(validData);
      expect(result).toEqual(validData);
    });

    it('should validate inline attachment', () => {
      const validData = {
        to: 'test@example.com',
        subject: 'Test Subject',
        html: '<p>Hello</p>',
        attachments: [
          {
            filename: 'image.png',
            content: 'base64imagedata',
            contentType: 'image/png',
            cid: 'image1',
            contentDisposition: 'inline' as const
          }
        ]
      };

      const result = sendEmailSchema.parse(validData);
      expect(result).toEqual(validData);
    });

    it('should reject when no template, html, or text provided', () => {
      const invalidData = {
        to: 'test@example.com',
        subject: 'Test Subject'
      };

      expect(() => sendEmailSchema.parse(invalidData)).toThrow();
    });

    it('should reject invalid email in to field', () => {
      const invalidData = {
        to: 'invalid-email',
        subject: 'Test Subject',
        html: '<p>Hello</p>'
      };

      expect(() => sendEmailSchema.parse(invalidData)).toThrow();
    });

    it('should reject empty subject', () => {
      const invalidData = {
        to: 'test@example.com',
        subject: '',
        html: '<p>Hello</p>'
      };

      expect(() => sendEmailSchema.parse(invalidData)).toThrow();
    });

    it('should reject invalid address object', () => {
      const invalidData = {
        to: { address: 'invalid-email', name: 'Test' },
        subject: 'Test Subject',
        html: '<p>Hello</p>'
      };

      expect(() => sendEmailSchema.parse(invalidData)).toThrow();
    });

    it('should reject invalid contentDisposition', () => {
      const invalidData = {
        to: 'test@example.com',
        subject: 'Test Subject',
        html: '<p>Hello</p>',
        attachments: [
          {
            filename: 'test.pdf',
            contentDisposition: 'invalid' as any
          }
        ]
      };

      expect(() => sendEmailSchema.parse(invalidData)).toThrow();
    });

    it('should reject empty attachment filename', () => {
      const invalidData = {
        to: 'test@example.com',
        subject: 'Test Subject',
        html: '<p>Hello</p>',
        attachments: [
          {
            filename: '',
            content: 'data'
          }
        ]
      };

      expect(() => sendEmailSchema.parse(invalidData)).toThrow();
    });

    it('should reject empty path in attachment', () => {
      const invalidData = {
        to: 'test@example.com',
        subject: 'Test Subject',
        html: '<p>Hello</p>',
        attachments: [
          {
            path: ''
          }
        ]
      };

      expect(() => sendEmailSchema.parse(invalidData)).toThrow();
    });

    it('should validate template with minimal fields', () => {
      const validData = {
        to: 'test@example.com',
        subject: 'Test Subject',
        template: {
          contentFileName: 'template.html'
        }
      };

      const result = sendEmailSchema.parse(validData);
      expect(result).toEqual(validData);
    });

    it('should reject template with empty contentFileName', () => {
      const invalidData = {
        to: 'test@example.com',
        subject: 'Test Subject',
        template: {
          contentFileName: ''
        }
      };

      expect(() => sendEmailSchema.parse(invalidData)).toThrow();
    });
  });
});
