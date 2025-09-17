import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { authenticateUser } from "@repo/auth/middlewares";
import { sendMailWithAttachments } from "../services/email";
import { sendEmailSchema } from "../schemas/sendTemplate";
import { describeRoute } from "hono-openapi";
import { verifyTransporter } from "../processors/createTransporter";

// Define the user type from the JWT payload
type User = {
  userId: string;
  // Add other user properties as needed
};

// Extend the ContextVariableMap to include our user type
declare module "hono" {
  interface ContextVariableMap {
    user: User;
  }
}

export const emailRoutes = new Hono()
  .get("/health", 
    describeRoute({ 
      summary: "Email service health check",
      tags: ["email"],
      responses: {
        200: {
          description: "Service is healthy",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  status: { type: "string", example: "ok" }
                }
              }
            }
          }
        }
      }
    }),
    (c) => c.json({ status: "ok" })
  )
  .get("/smtp-health",
    describeRoute({ 
      summary: "SMTP connectivity health check",
      description: "Verifies the SMTP server connection and authentication",
      tags: ["email"],
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: "SMTP connection is healthy",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  data: {
                    type: "object",
                    properties: {
                      status: { 
                        type: "string", 
                        example: "SMTP connection successful",
                        description: "Status message indicating SMTP connectivity"
                      },
                      timestamp: {
                        type: "string",
                        format: "date-time",
                        description: "ISO timestamp of when the check was performed"
                      }
                    }
                  },
                  error: { 
                    type: "object",
                    nullable: true,
                    properties: {
                      code: { type: "string" },
                      message: { type: "string" },
                      details: { type: "string", nullable: true }
                    }
                  }
                }
              }
            }
          }
        },
        400: {
          description: "Bad Request - Invalid request parameters",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse"
              }
            }
          }
        },
        401: { 
          description: "Unauthorized - Missing or invalid token",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse"
              }
            }
          }
        },
        500: {
          description: "Internal Server Error - Unexpected error occurred",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse"
              }
            }
          }
        },
        503: {
          description: "Service Unavailable - SMTP connection failed",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse"
              }
            }
          }
        }
      }
    }),
    authenticateUser({ roles: [-1] }),
    async (c) => {
      const startTime = Date.now();
      
      try {
        // Verify SMTP connection
        await verifyTransporter();
        const responseTime = Date.now() - startTime;
        
        const timestamp = new Date().toISOString();
        return c.json({ 
          success: true,
          data: { 
            status: "SMTP connection successful",
            timestamp: timestamp,
            responseTime: `${responseTime}ms`
          },
          error: null 
        });
      } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown SMTP error';
        const errorStack = error instanceof Error ? error.stack : undefined;
        const responseTime = Date.now() - startTime;
        
        // Log detailed error for debugging
        console.error('SMTP Health Check Error:', {
          timestamp: new Date().toISOString(),
          error: errorMessage,
          stack: process.env.NODE_ENV === 'development' ? errorStack : undefined,
          responseTime: `${responseTime}ms`
        });

        const timestamp = new Date().toISOString();
        return c.json({ 
          success: false, 
          data: {
            timestamp: timestamp,
            responseTime: `${responseTime}ms`
          },
          error: {
            code: "SMTP_CONNECTION_ERROR",
            message: "Failed to establish SMTP connection",
            details: errorMessage,
            ...(process.env.NODE_ENV === 'development' && errorStack ? { debug: { stack: errorStack } } : {})
          } 
        }, 503);
      }
    }
  )
  .post("/send-with-attachments",
    describeRoute({
      summary: "Send an email with attachments",
      description: "Sends an email with optional template rendering and attachments. Attachment URLs are preflight-checked.",
      tags: ["email"],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["to", "subject"],
              properties: {
                to: { 
                  oneOf: [
                    { type: "string", format: "email", example: "recipient@example.com" },
                    { 
                      type: "object",
                      properties: {
                        name: { type: "string", example: "John Doe" },
                        email: { type: "string", format: "email", example: "john@example.com" }
                      },
                      required: ["email"]
                    }
                  ]
                },
                subject: { type: "string", example: "Hello from our service" },
                cc: { 
                  oneOf: [
                    { type: "string", format: "email" },
                    { 
                      type: "array",
                      items: { 
                        oneOf: [
                          { type: "string", format: "email" },
                          { 
                            type: "object",
                            properties: {
                              name: { type: "string" },
                              email: { type: "string", format: "email" }
                            },
                            required: ["email"]
                          }
                        ]
                      }
                    }
                  ]
                },
                bcc: { 
                  oneOf: [
                    { type: "string", format: "email" },
                    { 
                      type: "array",
                      items: { 
                        oneOf: [
                          { type: "string", format: "email" },
                          { 
                            type: "object",
                            properties: {
                              name: { type: "string" },
                              email: { type: "string", format: "email" }
                            },
                            required: ["email"]
                          }
                        ]
                      }
                    }
                  ]
                },
                replyTo: { type: "string", format: "email" },
                senderName: { type: "string", example: "Support Team" },
                template: {
                  type: "object",
                  properties: {
                    contentFileName: { type: "string", example: "welcome-email" },
                    baseData: { type: "object", additionalProperties: true },
                    contentData: { type: "object", additionalProperties: true },
                    greetingsData: { type: "object", additionalProperties: true }
                  },
                  required: ["contentFileName"]
                },
                html: { type: "string" },
                text: { type: "string" },
                headers: { 
                  type: "object",
                  additionalProperties: { type: "string" }
                },
                attachments: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      filename: { type: "string" },
                      path: { type: "string" },
                      href: { type: "string" },
                      cid: { type: "string" },
                      contentDisposition: { 
                        type: "string", 
                        enum: ["attachment", "inline"],
                        default: "attachment"
                      }
                    },
                    anyOf: [
                      { required: ["filename", "path"] },
                      { required: ["filename", "href"] },
                      { required: ["filename", "content"] }
                    ]
                  }
                },
                ics: { type: "string" },
                messageIdSeed: { type: "string" }
              },
              oneOf: [
                { required: ["template"] },
                { required: ["html"] },
                { required: ["text"] }
              ]
            },
            examples: {
              "Template Email": {
                summary: "Send a templated email with attachments",
                value: {
                  to: "",
                  cc: "",
                  subject: "",
                  senderName: "",
                  template: {
                    contentFileName: "",
                    baseData: {
                      emailSubject: ""
                    },
                    contentData: {
                      title: "",
                      message: ""
                    },
                    greetingsData: {
                      recipientGreetingName: ""
                    }
                  },
                  headers: {
                    "X-Campaign": "",
                    "X-Thread": ""
                  },
                  attachments: [
                    {
                      filename: "",
                      path: "",
                      contentType: "",
                      contentDisposition: ""
                    }
                  ],
                  ics: ""
                }
              },
              "HTML Email": {
                summary: "Send a simple HTML email",
                value: {
                  to: "",
                  subject: "",
                  html: ""
                }
              },
              "Email with Attachments": {
                summary: "",
                value: {
                  to: "",
                  subject: "",
                  text: "",
                  attachments: [
                    {
                      filename: "",
                      path: "",
                      contentDisposition: ""
                    }
                  ]
                }
              }
            }
          }
        }
      },
      responses: {
        200: {
          description: "Email sent successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  messageId: { 
                    type: "string",
                    description: "Unique identifier for the sent message"
                  }
                }
              }
            }
          }
        },
        400: {
          description: "Invalid request or unreachable attachment URL",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  error: { type: "string" }
                }
              }
            }
          }
        },
        401: { 
          description: "Unauthorized - Missing or invalid token",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse"
              }
            }
          }
        },
        500: {
          description: "Internal server error",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse"
              }
            }
          }
        }
      }
    }),
    authenticateUser({ roles: [-1] }),
    zValidator("json", sendEmailSchema),
    async (c) => {
      const body = c.req.valid("json");
      const currentUser = c.get("user") as any;
      const userId = currentUser?.userId as string | undefined;

      const debug = String(process.env.SMTP_DEBUG || "").toLowerCase() === "true";
      if (debug) {
        const atts = (body as any)?.attachments;
        console.info("[Email]/send-with-attachments body.attachments:", Array.isArray(atts) ? atts.length : 0, Array.isArray(atts) ? atts.slice(0, 2) : []);
      }

      // Fallback: if validated body has no attachments but raw JSON does, merge them
      try {
        const raw = await c.req.json();
        const rawAtts = (raw as any)?.attachments;
        if (!Array.isArray((body as any).attachments) && Array.isArray(rawAtts)) {
          (body as any).attachments = rawAtts;
          if (debug) {
            console.info("[Email]/send-with-attachments merged raw attachments:", rawAtts.length);
          }
        }
      } catch (_) {
        // ignore if not JSON or already consumed by validator
      }

      try {
        const senderName = (body as any).senderName;
        const messageId = await sendMailWithAttachments({ userId, body, senderName });
        return c.json({ messageId });
      } catch (err: any) {
        const msg = String(err?.message || err);
        if (msg.includes("Unreachable attachment URL")) {
          return c.json({ error: msg }, 400);
        }
        throw err;
      }
    }
  );
