import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { authenticateUser } from "@repo/auth/middlewares";
import { getBrandingDocument, upsertBrandingForUser, deleteBrandingForUser } from "../services/branding";
import { upsertBrandingSchema } from "../schemas/branding";
import { describeRoute } from "hono-openapi";
import { z } from 'zod';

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

// Response schemas as OpenAPI schema objects
const brandingResponseSchema = {
  type: 'object' as const,
  properties: {
    branding: {
      type: 'object' as const,
      nullable: true,
      additionalProperties: true,
      description: 'The branding document or null if not found'
    }
  },
  required: ['branding']
};

const successResponseSchema: Record<string, unknown> = {
  type: 'object',
  properties: {
    success: {
      type: 'boolean',
      description: 'Indicates if the operation was successful'
    }
  },
  required: ['success']
} as const;

export const brandingRoutes = new Hono()
  .get("", 
    describeRoute({ 
      summary: "Get current user's email branding",
      description: "Retrieves the email branding settings for the authenticated user.",
      tags: ["email"],
      responses: {
        200: {
          description: "Successfully retrieved branding settings",
          content: {
            "application/json": {
              schema: brandingResponseSchema
            }
          }
        },
        401: { description: "Unauthorized - User not authenticated" },
        500: { description: "Internal server error" }
      }
    }),
    authenticateUser({ roles: [-1] }), 
    async (c) => {
      try {
        const user = c.get("user");
        const doc = await getBrandingDocument(user.userId);
        return c.json({ branding: doc ?? null });
      } catch (error) {
        console.error('Error getting branding document:', error);
        return c.json(
          { error: 'Failed to retrieve branding settings' },
          { status: 500 }
        );
      }
    }
  )
  .put("", 
    describeRoute({ 
      summary: "Create or update current user's email branding",
      description: "Creates or updates the email branding settings for the authenticated user.",
      tags: ["email"],
      requestBody: {
        description: "Branding settings to create or update",
        required: true,
        content: {
"application/json": {
            schema: {
              type: 'object',
              properties: {
                logoSrc: { type: 'string', format: 'uri' },
                logoHref: { type: 'string', format: 'uri' },
                logoAlt: { type: 'string' },
                senderFooterName: { type: 'string' },
                senderStreetAddress: { type: 'string' },
                senderPlace: { type: 'string' },
                senderPostCode: { type: 'string' },
                senderVATorTaxID: { type: 'string' },
                senderTelephone: { type: 'string' },
                senderEmailAddress: { type: 'string', format: 'email' },
                senderWebAddress: { type: 'string', format: 'uri' },
                senderClosingName: { type: 'string' }
              }
            }
          }
        }
      },
      responses: {
        200: {
          description: "Successfully created or updated branding settings",
          content: {
            "application/json": {
              schema: successResponseSchema
            }
          }
        },
        400: { description: "Invalid request body" },
        401: { description: "Unauthorized - User not authenticated" },
        500: { description: "Internal server error" }
      }
    }),
    authenticateUser({ roles: [-1] }), 
    zValidator("json", upsertBrandingSchema), 
    async (c) => {
      try {
        const user = c.get("user");
        const body = c.req.valid("json");
        await upsertBrandingForUser(user.userId, body);
        return c.json({ success: true });
      } catch (error) {
        console.error('Error upserting branding:', error);
        return c.json(
          { error: 'Failed to update branding settings' },
          { status: 500 }
        );
      }
    }
  )
  .delete("", 
    describeRoute({ 
      summary: "Delete current user's email branding",
      description: "Deletes the email branding settings for the authenticated user.",
      tags: ["email"],
      responses: {
        200: {
          description: "Successfully deleted branding settings",
          content: {
            "application/json": {
              schema: successResponseSchema
            }
          }
        },
        401: { description: "Unauthorized - User not authenticated" },
        500: { description: "Internal server error" }
      }
    }),
    authenticateUser({ roles: [-1] }), 
    async (c) => {
      try {
        const user = c.get("user");
        await deleteBrandingForUser(user.userId);
        return c.json({ success: true });
      } catch (error) {
        console.error('Error deleting branding:', error);
        return c.json(
          { error: 'Failed to delete branding settings' },
          { status: 500 }
        );
      }
    }
  );
