import { vi } from 'vitest';

export const getConfig = vi.fn().mockReturnValue({
  emailFrom: '"Default Sender" <default@example.com>',
  emailHost: 'smtp.example.com',
  emailPort: 587,
  emailSecure: false,
  emailUser: 'user',
  emailPassword: 'password',
  emailTemplatesDir: 'templates',
  messageIdDomain: 'test.com',
  emailBranding: {
    logoUrl: 'https://example.com/logo.png',
    companyName: 'Test Company',
    primaryColor: '#007bff',
    secondaryColor: '#6c757d',
    footerText: ' 2023 Test Company. All rights reserved.'
  }
});

export const setCustomBranding = vi.fn();
export const clearCustomBranding = vi.fn();
