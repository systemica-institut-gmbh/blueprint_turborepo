import { describe, test, expect } from "bun:test";
import { createTransport } from "../src/processors/createTransporter";
import type {
  smtpConfig,
  senderConfig,
  createTransporter,
} from "../src/schemas/email";
import type { Transporter } from "nodemailer";

type TransporterWithInternals = Transporter & {
  transporter?: {
    options?: {
      secure?: boolean;
      requireTLS?: boolean;
      tls?: { rejectUnauthorized?: boolean; minVersion?: string };
      host?: string;
      port?: number;
      auth?: { user?: string };
      debug?: boolean;
      logger?: boolean;
      pool?: boolean;
      maxConnections?: number;
      maxMessages?: number;
    };
  };
  _defaults?: { from?: string };
};

describe("createTransporter", () => {
  const validSmtpConfig: smtpConfig = {
    host: "smtp.gmail.com",
    port: 587,
    user: "test@example.com",
    password: "test-password",
  };

  const validSenderConfig: senderConfig = {
    from: "test@example.com",
    alias: "Test Sender",
  };

  const validTransporterOptions: createTransporter = {
    secure: true,
    requireTLS: true,
    rejectUnauthorized: true,
    debug: false,
  };

  test("should create transporter with valid configuration", () => {
    const transporter = createTransport({
      smtp: validSmtpConfig,
      transporterOptions: validTransporterOptions,
      sender: validSenderConfig,
    });

    expect(transporter).toBeDefined();
    expect(typeof transporter.sendMail).toBe("function");

    const options = (transporter as TransporterWithInternals).transporter
      ?.options;
    expect(options?.secure).toBe(true);
    expect(options?.requireTLS).toBe(true);
    expect(options?.tls?.rejectUnauthorized).toBe(true);
    expect(options?.host).toBe("smtp.gmail.com");
    expect(options?.port).toBe(587);
    expect(options?.auth?.user).toBe("test@example.com");
  });

  test("should throw error for invalid SMTP configuration", () => {
    const invalidSmtpConfig = {
      host: "",
      port: -1,
      user: "invalid-email",
      password: "",
    };

    expect(() => {
      createTransport({
        smtp: invalidSmtpConfig as unknown as smtpConfig,
        transporterOptions: validTransporterOptions,
        sender: validSenderConfig,
      });
    }).toThrow();
  });

  test("should throw error for missing required SMTP fields", () => {
    const incompleteSmtpConfig = {
      host: "smtp.gmail.com",
    };

    expect(() => {
      createTransport({
        smtp: incompleteSmtpConfig as unknown as smtpConfig,
        transporterOptions: validTransporterOptions,
        sender: validSenderConfig,
      });
    }).toThrow();
  });

  test("should create transporter with minimal configuration", () => {
    const transporter = createTransport({
      smtp: validSmtpConfig,
      transporterOptions: {},
      sender: validSenderConfig,
    });

    expect(transporter).toBeDefined();

    const options = (transporter as TransporterWithInternals).transporter
      ?.options;
    expect(options?.host).toBe("smtp.gmail.com");
    expect(options?.port).toBe(587);
    expect(options?.auth?.user).toBe("test@example.com");
  });

  test("should apply sender configuration correctly", () => {
    // Test with alias
    const transporterWithAlias = createTransport({
      smtp: validSmtpConfig,
      transporterOptions: validTransporterOptions,
      sender: validSenderConfig,
    });

    expect(transporterWithAlias).toBeDefined();
    expect(
      (transporterWithAlias as TransporterWithInternals)._defaults?.from,
    ).toBe('"Test Sender" <test@example.com>');
    expect(typeof transporterWithAlias.sendMail).toBe("function");

    // Test without alias
    const senderConfigWithoutAlias: senderConfig = {
      from: "test@example.com",
    };

    const transporterWithoutAlias = createTransport({
      smtp: validSmtpConfig,
      transporterOptions: validTransporterOptions,
      sender: senderConfigWithoutAlias,
    });

    expect(transporterWithoutAlias).toBeDefined();
    expect(
      (transporterWithoutAlias as TransporterWithInternals)._defaults?.from,
    ).toBe("test@example.com");
    expect(typeof transporterWithoutAlias.sendMail).toBe("function");
  });

  test("should handle debug mode correctly", () => {
    const transporter = createTransport({
      smtp: validSmtpConfig,
      transporterOptions: { ...validTransporterOptions, debug: true },
      sender: validSenderConfig,
    });

    expect(transporter).toBeDefined();

    const options = (transporter as TransporterWithInternals).transporter
      ?.options;
    expect(options?.debug).toBe(true);
    expect(options?.logger).toBe(true);
  });

  test("should enforce TLS security settings", () => {
    const transporter = createTransport({
      smtp: validSmtpConfig,
      transporterOptions: {
        secure: true,
        requireTLS: true,
        rejectUnauthorized: true,
        tlsMinVersion: "TLSv1.2",
      },
      sender: validSenderConfig,
    });

    expect(transporter).toBeDefined();

    const options = (transporter as TransporterWithInternals).transporter
      ?.options;
    expect(options?.secure).toBe(true);
    expect(options?.requireTLS).toBe(true);
    expect(options?.tls?.minVersion).toBe("TLSv1.2");
    expect(options?.tls?.rejectUnauthorized).toBe(true);
  });

  test("should throw validation error for insecure security options", () => {
    // Test secure: false
    expect(() =>
      createTransport({
        smtp: validSmtpConfig,
        transporterOptions: {
          secure: false as unknown as true,
          requireTLS: true,
          rejectUnauthorized: true,
        },
      }),
    ).toThrow();

    // Test requireTLS: false
    expect(() =>
      createTransport({
        smtp: validSmtpConfig,
        transporterOptions: {
          secure: true,
          requireTLS: false as unknown as true,
          rejectUnauthorized: true,
        },
      }),
    ).toThrow();

    // Test rejectUnauthorized: false
    expect(() =>
      createTransport({
        smtp: validSmtpConfig,
        transporterOptions: {
          secure: true,
          requireTLS: true,
          rejectUnauthorized: false as unknown as true,
        },
      }),
    ).toThrow();
  });

  test("should handle connection pooling options", () => {
    const transporter = createTransport({
      smtp: validSmtpConfig,
      transporterOptions: {
        secure: true,
        requireTLS: true,
        rejectUnauthorized: true,
        pool: true,
        maxConnections: 5,
        maxMessages: 100,
      },
      sender: validSenderConfig,
    });

    expect(transporter).toBeDefined();

    const options = (transporter as TransporterWithInternals).transporter
      ?.options;
    expect(options?.pool).toBe(true);
    expect(options?.maxConnections).toBe(5);
    expect(options?.maxMessages).toBe(100);
  });

  test("should validate sender configuration", () => {
    const invalidSenderConfig = {
      from: "invalid-email",
      alias: "Test Sender",
    };

    expect(() => {
      createTransport({
        smtp: validSmtpConfig,
        transporterOptions: validTransporterOptions,
        sender: invalidSenderConfig as unknown as senderConfig,
      });
    }).toThrow();
  });

  test("should handle sender alias with newlines (should fail)", () => {
    const invalidSenderConfig = {
      from: "test@example.com",
      alias: "Test\nSender",
    };

    expect(() => {
      createTransport({
        smtp: validSmtpConfig,
        transporterOptions: validTransporterOptions,
        sender: invalidSenderConfig as unknown as senderConfig,
      });
    }).toThrow();
  });

  test("should create transporter without sender configuration", () => {
    const transporter = createTransport({
      smtp: validSmtpConfig,
      transporterOptions: {
        secure: true,
        requireTLS: true,
        rejectUnauthorized: true,
      },
    });

    expect(transporter).toBeDefined();
    expect(
      (transporter as TransporterWithInternals)._defaults?.from,
    ).toBeUndefined();
    expect(typeof transporter.sendMail).toBe("function");
  });
});
