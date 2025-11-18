import { describe, test, expect, beforeAll } from "bun:test";
import { renderEmailTemplateProcessor } from "../src/processors/renderEmailTemplate";
import type { emailTemplate } from "../src/schemas/templateParameters";

describe("renderEmailTemplate", () => {
  beforeAll(() => {
    // Minimal env so getEmailConfig() does not fail in tests that only render templates
    process.env.SMTP_HOST = process.env.SMTP_HOST || "localhost";
    process.env.SMTP_PORT = process.env.SMTP_PORT || "587";
    process.env.SMTP_USER = process.env.SMTP_USER || "test@example.com";
    process.env.SMTP_PASSWORD = process.env.SMTP_PASSWORD || "password";
    process.env.EMAIL_SECURE = process.env.EMAIL_SECURE || "false";
    process.env.EMAIL_REQUIRE_TLS = process.env.EMAIL_REQUIRE_TLS || "false";
    process.env.EMAIL_REJECT_UNAUTHORIZED =
      process.env.EMAIL_REJECT_UNAUTHORIZED || "false";
    process.env.EMAIL_FROM = process.env.EMAIL_FROM || "test@example.com";
    process.env.EMAIL_ALIAS = process.env.EMAIL_ALIAS || "Test Sender";
  });
  const validTemplate: emailTemplate = {
    logo: {
      logo: {
        url: "https://example.com/logo.png",
        alt: "Test Logo",
        width: 150,
        height: 150,
      },
    },
    salutation: {
      firstname: "John",
      surname: "Doe",
    },
    body: {
      title: "Welcome to our service!",
      message: "Thank you for joining us.",
      highlights: ["Feature 1", "Feature 2", "Feature 3"],
    },
    signoff: {
      company: "Acme Corp",
    },
    footer: {
      company: "Acme Corp",
      firstname: "Hans",
      surname: "Müller",
      streetAddress: "123 Main St",
      postalCode: "12345",
      city: "New York",
      email: "contact@acme.com",
      website: "https://acme.com",
      vatId: "DE276543210",
      phone: "+49 30 1234567",
    },
  };

  describe("Basic Functionality", () => {
    test("should render template with valid data", async () => {
      const result = await renderEmailTemplateProcessor(
        "letter",
        validTemplate,
      );

      expect(result).toBeDefined();
      expect(result.html).toContain("John Doe");
      expect(result.html).toContain("Acme Corp");
      expect(result.text).toBeDefined();
      expect(result.inline).toBeDefined();
    });

    test("should handle template with simple string body content", async () => {
      const templateWithStringBody: emailTemplate = {
        ...validTemplate,
        body: {
          letterContent: "This is a simple string message.",
        },
      };

      const result = await renderEmailTemplateProcessor(
        "letter",
        templateWithStringBody,
      );

      expect(result.html).toBeDefined();
      expect(result.text).toBeDefined();
      expect(result.html).toContain("This is a simple string message.");
      expect(result.text).toContain("This is a simple string message.");
    });

    test("should handle template with minimal data", async () => {
      const minimalTemplate: emailTemplate = {
        salutation: "Hello",
        body: "Test message",
        signoff: "Thanks",
        footer: "Footer",
      };

      const result = await renderEmailTemplateProcessor(
        "letter",
        minimalTemplate,
      );

      expect(result.html).toBeDefined();
      expect(result.text).toBeDefined();
      expect(result.html.length).toBeGreaterThan(0);
      expect(result.text.length).toBeGreaterThan(0);

      expect(result.html).toContain("Hello");
      expect(result.html).toContain("Thanks");
      expect(result.html).toContain("Footer");

      expect(result.text).toContain("Hello");
      expect(result.text).toContain("Thanks");
      expect(result.text).toContain("Footer");
    });
  });

  describe("Salutation", () => {
    test("should handle template with string salutation", async () => {
      const templateWithStringSalutation: emailTemplate = {
        ...validTemplate,
        salutation: "Hello there!",
      };

      const result = await renderEmailTemplateProcessor(
        "letter",
        templateWithStringSalutation,
      );

      expect(result.html).toContain("Hello there!");
    });

    test("should handle salutation with firstname and surname", async () => {
      const templateWithNameSalutation: emailTemplate = {
        ...validTemplate,
        salutation: {
          firstname: "Jane",
          surname: "Smith",
        },
      };

      const result = await renderEmailTemplateProcessor(
        "letter",
        templateWithNameSalutation,
      );

      expect(result.html).toContain("Jane Smith");
      expect(result.text).toContain("Jane Smith");
    });

    test("should throw error for salutation with only firstname", async () => {
      const invalidTemplate = {
        salutation: {
          firstname: "John",
          // missing surname
        },
      };

      expect(
        renderEmailTemplateProcessor(
          "letter",
          invalidTemplate as unknown as emailTemplate,
        ),
      ).rejects.toThrow("Provide firstname and surname for salutation.");
    });

    test("should throw error for salutation with only surname", async () => {
      const invalidTemplate = {
        salutation: {
          surname: "Doe",
          // missing firstname
        },
      };

      expect(
        renderEmailTemplateProcessor(
          "letter",
          invalidTemplate as unknown as emailTemplate,
        ),
      ).rejects.toThrow("Provide firstname and surname for salutation.");
    });

    test("should throw error for salutation with empty firstname", async () => {
      const invalidTemplate = {
        salutation: {
          firstname: "",
          surname: "Doe",
        },
      };

      expect(
        renderEmailTemplateProcessor(
          "letter",
          invalidTemplate as unknown as emailTemplate,
        ),
      ).rejects.toThrow("Provide firstname and surname for salutation.");
    });

    test("should throw error for salutation with empty surname", async () => {
      const invalidTemplate = {
        salutation: {
          firstname: "John",
          surname: "",
        },
      };

      expect(
        renderEmailTemplateProcessor(
          "letter",
          invalidTemplate as unknown as emailTemplate,
        ),
      ).rejects.toThrow("Provide firstname and surname for salutation.");
    });
  });

  describe("Signoff", () => {
    test("should handle template with string signoff", async () => {
      const templateWithStringSignoff: emailTemplate = {
        ...validTemplate,
        signoff: "Best regards",
      };

      const result = await renderEmailTemplateProcessor(
        "letter",
        templateWithStringSignoff,
      );

      expect(result.html).toContain("Best regards");
    });

    test("should handle signoff with company", async () => {
      const templateWithCompanySignoff: emailTemplate = {
        ...validTemplate,
        signoff: {
          company: "Acme Corp",
        },
      };

      const result = await renderEmailTemplateProcessor(
        "letter",
        templateWithCompanySignoff,
      );

      expect(result.html).toBeDefined();
      expect(result.text).toBeDefined();
      expect(result.html).toContain("Acme Corp");
      expect(result.text).toContain("Acme Corp");
      expect(result.html).toMatch(/Acme Corp/);
    });

    test("should handle signoff with firstname and surname", async () => {
      const templateWithNameSignoff: emailTemplate = {
        ...validTemplate,
        signoff: {
          firstname: "Jane",
          surname: "Smith",
        },
      };

      const result = await renderEmailTemplateProcessor(
        "letter",
        templateWithNameSignoff,
      );

      expect(result.html).toBeDefined();
      expect(result.text).toBeDefined();
      expect(result.html).toContain("Jane Smith");
      expect(result.text).toContain("Jane Smith");
      expect(result.html).toMatch(/Jane Smith/);
    });

    test("should throw error for signoff with only firstname", async () => {
      const invalidTemplate = {
        signoff: {
          firstname: "John",
          // missing surname and no company
        },
      };

      expect(
        renderEmailTemplateProcessor(
          "letter",
          invalidTemplate as unknown as emailTemplate,
        ),
      ).rejects.toThrow(
        "Provide either company or both firstname and surname for signoff.",
      );
    });

    test("should throw error for signoff with only surname", async () => {
      const invalidTemplate = {
        signoff: {
          surname: "Doe",
          // missing firstname and no company
        },
      };

      expect(
        renderEmailTemplateProcessor(
          "letter",
          invalidTemplate as unknown as emailTemplate,
        ),
      ).rejects.toThrow(
        "Provide either company or both firstname and surname for signoff.",
      );
    });

    test("should throw error for signoff with empty firstname", async () => {
      const invalidTemplate = {
        signoff: {
          firstname: "",
          surname: "Doe",
        },
      };

      expect(
        renderEmailTemplateProcessor(
          "letter",
          invalidTemplate as unknown as emailTemplate,
        ),
      ).rejects.toThrow(
        "Provide either company or both firstname and surname for signoff.",
      );
    });

    test("should throw error for signoff with empty surname", async () => {
      const invalidTemplate = {
        signoff: {
          firstname: "John",
          surname: "",
        },
      };

      expect(
        renderEmailTemplateProcessor(
          "letter",
          invalidTemplate as unknown as emailTemplate,
        ),
      ).rejects.toThrow(
        "Provide either company or both firstname and surname for signoff.",
      );
    });

    test("should prioritize company over name when both are provided", async () => {
      const templateWithBoth = {
        signoff: {
          company: "Acme Corp",
          firstname: "John",
          surname: "Doe",
        },
        body: "Test message",
      };

      const result = await renderEmailTemplateProcessor(
        "letter",
        templateWithBoth as unknown as emailTemplate,
      );

      // Company should be used, not the name
      expect(result.html).toContain("Acme Corp");
      expect(result.html).not.toContain("John Doe");
      expect(result.text).toContain("Acme Corp");
      expect(result.text).not.toContain("John Doe");
    });
  });

  describe("Footer", () => {
    test("should handle template with string footer", async () => {
      const templateWithStringFooter: emailTemplate = {
        ...validTemplate,
        footer: "Company Footer",
      };

      const result = await renderEmailTemplateProcessor(
        "letter",
        templateWithStringFooter,
      );

      expect(result.html).toBeDefined();
      expect(result.text).toBeDefined();
      expect(result.html).toContain("Company Footer");
      expect(result.text).toContain("Company Footer");
    });

    test("should handle template with complete footer data", async () => {
      const templateWithCompleteFooter: emailTemplate = {
        ...validTemplate,
        footer: {
          company: "Test Company",
          firstname: "John",
          surname: "Doe",
          streetAddress: "123 Main St",
          postalCode: "12345",
          city: "New York",
          email: "contact@test.com",
          website: "https://test.com",
          vatId: "DE123456789",
          phone: "+1 555 123-4567",
        },
      };

      const result = await renderEmailTemplateProcessor(
        "letter",
        templateWithCompleteFooter,
      );

      expect(result.html).toBeDefined();
      expect(result.text).toBeDefined();
      expect(result.html).toContain("Test Company");
      expect(result.html).toContain("John Doe");
      expect(result.html).toContain("123 Main St");
      expect(result.html).toContain("12345");
      expect(result.html).toContain("New York");
      expect(result.html).toContain("contact@test.com");
      expect(result.html).toContain("https://test.com");
      expect(result.html).toContain("DE123456789");
      expect(result.html).toContain("+15551234567");
    });

    test("should throw error for footer with only firstname", async () => {
      const invalidTemplate = {
        footer: {
          firstname: "John",
          streetAddress: "123 Main St",
          postalCode: "12345",
          city: "New York",
          // missing surname and no company
        },
      };

      expect(
        renderEmailTemplateProcessor(
          "letter",
          invalidTemplate as unknown as emailTemplate,
        ),
      ).rejects.toThrow(
        "Provide either company or both firstname and surname for footer.",
      );
    });

    test("should throw error for footer with only surname", async () => {
      const invalidTemplate = {
        footer: {
          surname: "Doe",
          streetAddress: "123 Main St",
          postalCode: "12345",
          city: "New York",
          // missing firstname and no company
        },
      };

      expect(
        renderEmailTemplateProcessor(
          "letter",
          invalidTemplate as unknown as emailTemplate,
        ),
      ).rejects.toThrow(
        "Provide either company or both firstname and surname for footer.",
      );
    });

    test("should throw error for footer with empty firstname", async () => {
      const invalidTemplate = {
        footer: {
          firstname: "",
          surname: "Doe",
          streetAddress: "123 Main St",
          postalCode: "12345",
          city: "New York",
        },
      };

      expect(
        renderEmailTemplateProcessor(
          "letter",
          invalidTemplate as unknown as emailTemplate,
        ),
      ).rejects.toThrow(
        "Provide either company or both firstname and surname for footer.",
      );
    });

    test("should throw error for footer with empty surname", async () => {
      const invalidTemplate = {
        footer: {
          firstname: "John",
          surname: "",
          streetAddress: "123 Main St",
          postalCode: "12345",
          city: "New York",
        },
      };

      expect(
        renderEmailTemplateProcessor(
          "letter",
          invalidTemplate as unknown as emailTemplate,
        ),
      ).rejects.toThrow(
        "Provide either company or both firstname and surname for footer.",
      );
    });

    test("should accept footer with company only", async () => {
      const validTemplate = {
        footer: {
          company: "Acme Corp",
          streetAddress: "123 Main St",
          postalCode: "12345",
          city: "New York",
        },
        body: "Test message",
      };

      const result = await renderEmailTemplateProcessor(
        "letter",
        validTemplate as unknown as emailTemplate,
      );
      expect(result.html).toBeDefined();
      expect(result.text).toBeDefined();
    });

    test("should accept footer with complete firstname and surname", async () => {
      const validTemplate = {
        footer: {
          firstname: "John",
          surname: "Doe",
          streetAddress: "123 Main St",
          postalCode: "12345",
          city: "New York",
        },
        body: "Test message",
      };

      const result = await renderEmailTemplateProcessor(
        "letter",
        validTemplate as unknown as emailTemplate,
      );
      expect(result.html).toBeDefined();
      expect(result.text).toBeDefined();
    });

    test("should prioritize company over name in footer when both are provided", async () => {
      const templateWithBoth = {
        footer: {
          company: "Acme Corp",
          firstname: "John",
          surname: "Doe",
          streetAddress: "123 Main St",
          postalCode: "12345",
          city: "New York",
        },
        body: "Test message",
      };

      const result = await renderEmailTemplateProcessor(
        "letter",
        templateWithBoth as unknown as emailTemplate,
      );

      // Company should be used, not the name
      expect(result.html).toContain("Acme Corp");
      expect(result.html).not.toContain("John Doe");
      expect(result.text).toContain("Acme Corp");
      expect(result.text).not.toContain("John Doe");
    });
  });

  describe("Logo", () => {
    test("should handle template with logo data", async () => {
      const templateWithLogo: emailTemplate = {
        ...validTemplate,
        logo: {
          logo: {
            url: "https://example.com/logo.png",
            alt: "Company Logo",
            width: 200,
            height: 100,
          },
        },
      };

      const result = await renderEmailTemplateProcessor(
        "letter",
        templateWithLogo,
      );

      expect(result.html).toBeDefined();
      expect(result.text).toBeDefined();
      expect(result.html.length).toBeGreaterThan(0);
      expect(result.text.length).toBeGreaterThan(0);

      expect(result.html).toContain("Company Logo");
      expect(result.html).toContain('width="200"');
      expect(result.html).toContain('height="100"');
      expect(result.html).toContain("https://example.com/logo.png");
    });
  });

  describe("CID and Text Processing", () => {
    test("should process CIDs for inline assets", async () => {
      const templateWithCid = {
        ...validTemplate,
        body: 'Check out this image: <img src="cid:test-image.png" alt="Test">',
      };

      const result = await renderEmailTemplateProcessor(
        "letter",
        templateWithCid,
        {
          messageIdSeed: "test-seed",
          messageIdDomain: "example.com",
        },
      );

      expect(result.html).toBeDefined();
      expect(result.text).toBeDefined();
      expect(result.inline).toBeDefined();
      expect(Array.isArray(result.inline)).toBe(true);

      // Check that CID references are processed
      if (result.inline.length > 0) {
        expect(result.inline[0]).toHaveProperty("cid");
        expect(result.inline[0]).toHaveProperty("content");
        expect(result.inline[0]).toHaveProperty("contentType");
      }
    });

    test("should generate plain text version", async () => {
      const result = await renderEmailTemplateProcessor(
        "letter",
        validTemplate,
      );

      expect(result.text).toBeDefined();
      expect(result.text.length).toBeGreaterThan(0);
      expect(result.text).toContain("John Doe");
      expect(result.text).toContain("Acme Corp");

      // Verify plain text doesn't contain HTML tags
      expect(result.text).not.toMatch(/<[^>]*>/);

      // Verify it's properly formatted plain text
      expect(result.text).toMatch(/John Doe/);
      expect(result.text).toMatch(/Acme Corp/);
    });
  });

  describe("CSS Variable Replacement and HTML Escaping", () => {
    test("should replace CSS variables and escape HTML content", async () => {
      const templateWithSecurityContent: emailTemplate = {
        salutation: {
          firstname: "<script>alert('xss')</script>",
          surname: "Doe & Associates",
        },
        body: {
          title: "Welcome to <b>Our Service</b>!",
          message: "Thank you for joining us. We're excited to have you!",
          highlights: ["Feature 1", "Feature 2", "Feature 3"],
        },
        signoff: {
          company: "Acme Corp",
        },
        footer: {
          firstname: "John & Jane",
          surname: "Smith",
          streetAddress: "123 Main St",
          postalCode: "12345",
          city: "New York",
          email: "contact@acme.com",
          website: "https://acme.com",
        },
      };

      const result = await renderEmailTemplateProcessor(
        "letter",
        templateWithSecurityContent,
        {
          theme: {
            colors: {
              link: "#000000",
            },
            typography: {},
            spacing: {},
          },
        },
      );

      expect(result.html).not.toContain("var(--");

      expect(result.html).toContain(
        "&lt;script&gt;alert(&#039;xss&#039;)&lt;/script&gt;",
      );
      expect(result.html).toContain("Doe &amp; Associates");
      expect(result.html).toContain("John &amp; Jane");
      expect(result.html).not.toContain("<script>alert('xss')</script>");
      expect(result.html).not.toContain("Doe & Associates");
      expect(result.html).not.toContain("John & Jane");

      expect(result.html).not.toContain("alert('xss')");
      expect(result.html).not.toContain("John & Jane");
      expect(result.html).not.toContain("<script>");
    });
  });

  describe("Path Security Validation", () => {
    test("should reject malicious template names with path traversal", async () => {
      const template = {
        salutation: "Hello",
        body: "Test content",
        signoff: "Thanks",
        footer: "Footer",
      };

      const maliciousNames = [
        "../templates/base",
        "../../../etc/passwd",
        "..\\..\\windows\\system32",
        "contents/../../../etc/passwd",
        "letter/../base",
      ];

      for (const maliciousName of maliciousNames) {
        expect(
          renderEmailTemplateProcessor(maliciousName, template),
        ).rejects.toThrow();
      }
    });

    test("should reject absolute paths", async () => {
      const template = {
        salutation: "Hello",
        body: "Test content",
        signoff: "Thanks",
        footer: "Footer",
      };

      const absolutePaths = [
        "/etc/passwd",
        "C:\\Windows\\System32",
        "/home/user/secret",
      ];

      for (const absolutePath of absolutePaths) {
        expect(
          renderEmailTemplateProcessor(absolutePath, template),
        ).rejects.toThrow();
      }
    });
  });
});
