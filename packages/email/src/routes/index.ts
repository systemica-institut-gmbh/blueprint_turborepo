import { describeRoute } from "hono-openapi";
import { validator as zValidator } from "hono-openapi/zod";
import { renderEmailTemplate } from "../processors/renderEmailTemplateProcessor";
import { sendEmailProcessor } from "../processors/sendEmailProcessor";
import { sendEmailSchema } from "../schemas/sendTemplate";
import { getBrandingForUser } from "../services/branding";
import { upsertBrandingForUser, getBrandingDocument, deleteBrandingForUser } from "../services/branding";
import { upsertBrandingSchema } from "../schemas/branding";
import { authenticateUser } from "@repo/auth/middlewares";
import { createTransporter } from "../processors/createTransporter";
import type { App } from "@repo/shared/hono/app";

export const registerEmailRoutes = (app: App) => {
  app.use(describeRoute({ tags: ["email"] }));

  app.get("/health", describeRoute({ summary: "Email service health check" }), (c) => 
    c.json({ status: "ok" })
  );

  app.post(
    "/send",
    describeRoute({
      summary: "Send an email",
      description: "Send an email using either a predefined template with data or raw HTML/text.",
    }),
    authenticateUser({ roles: [-1] }),
    zValidator("json", sendEmailSchema),
    async (c) => {
      const body = c.req.valid("json");
      const currentUser = c.get("user") as any;
      const userId = currentUser?.userId as string | undefined;
      
      // Get user branding
      const userBranding = await getBrandingForUser(userId);

      let html: string | undefined = body.html;
      let text: string | undefined = body.text;

      // Render template if provided (with user branding overrides)
      if (body.template) {
        const rendered = await renderEmailTemplate(
          {
            contentFileName: body.template.contentFileName,
            baseData: body.template.baseData,
            contentData: body.template.contentData,
            greetingsData: body.template.greetingsData,
          } as any,
          { brandingOverrides: userBranding || undefined }
        );
        html = rendered.html;
        text = rendered.text;
      }

      // Determine From header using branding
      const brandingFrom = userBranding?.senderEmailAddress
        ? `${userBranding?.senderFooterName || userBranding?.senderClosingName || ""} <${userBranding.senderEmailAddress}>`
        : undefined;

      // Create transporter with user branding
      const transporter = createTransporter(userBranding || undefined);

      // Send email with the created transporter
      const messageId = await sendEmailProcessor(transporter, {
        to: body.to as any,
        from: (brandingFrom || body.from) as any,
        subject: body.subject,
        text,
        html,
        headers: body.headers,
      });

      return c.json({ messageId });
    }
  );

  // CRUD endpoints for branding
  app.get("/branding", describeRoute({ summary: "Get current user's email branding" }), 
    authenticateUser({ roles: [-1] }), 
    async (c) => {
      const user = c.get("user");
      const doc = await getBrandingDocument((user as any).userId);
      return c.json({ branding: doc ?? null });
    }
  );

  app.put("/branding", describeRoute({ summary: "Create or update current user's email branding" }), 
    authenticateUser({ roles: [-1] }), 
    zValidator("json", upsertBrandingSchema), 
    async (c) => {
      const user = c.get("user");
      const body = c.req.valid("json");
      await upsertBrandingForUser((user as any).userId, body);
      return c.json({ success: true });
    }
  );

  app.delete("/branding", describeRoute({ summary: "Delete current user's email branding" }), 
    authenticateUser({ roles: [-1] }), 
    async (c) => {
      const user = c.get("user");
      await deleteBrandingForUser((user as any).userId);
      return c.json({ success: true });
    }
  );
};
