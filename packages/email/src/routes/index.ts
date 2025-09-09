import { describeRoute } from "hono-openapi";
import { validator as zValidator } from "hono-openapi/zod";
import { sendEmailSchema } from "../schemas/sendTemplate";
import { upsertBrandingForUser, getBrandingDocument, deleteBrandingForUser } from "../services/branding";
import { upsertBrandingSchema } from "../schemas/branding";
import { authenticateUser } from "@repo/auth/middlewares";
import type { App } from "@repo/shared/hono/app";
import { sendMailWithAttachments } from "../services/sendMailService";
import { verifyTransporter } from "../processors/transporter";
import { clearEmailCache, clearEmailRedisCache, getEmailTemplateCacheSnapshot } from "../processors/renderEmailTemplate";

export const registerEmailRoutes = (app: App) => {
  app.use(describeRoute({ tags: ["email"] }));

  app.get("/health", describeRoute({ summary: "Email service health check" }), (c) => 
    c.json({ status: "ok" })
  );

  // SMTP connectivity health check (verifies transporter)
  app.get(
    "/smtp-health",
    describeRoute({ summary: "SMTP connectivity health check" }),
    authenticateUser({ roles: [-1] }),
    async (c) => {
      try {
        await verifyTransporter();
        return c.json({ ok: true });
      } catch (err: any) {
        return c.json({ ok: false, error: String(err?.message || err) }, 503);
      }
    }
  );

  app.post(
    "/send-with-attachments",
    describeRoute({
      summary: "Send an email ",
      description: "Sends an email with optional template rendering and attachments. Attachment URLs are preflight-checked.",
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
        const senderName = (body as any).senderName; // Extract senderName from request body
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

    // Snapshot template cache (memory and Redis) for verification
    app.get(
      "/templates/cache/snapshot",
      describeRoute({ summary: "Snapshot template cache (memory/Redis)" }),
      authenticateUser({ roles: [-1] }),
      async (c) => {
        try {
          const snap = await getEmailTemplateCacheSnapshot();
          // Also log to console for visibility during manual verification
          console.info("[Email]/templates/cache/snapshot", snap);
          return c.json({ success: true, ...snap });
        } catch (err: any) {
          return c.json({ success: false, error: String(err?.message || err) }, 500);
        }
      }
    );

    // Clear template cache (memory and Redis)
    app.delete(
      "/templates/cache",
      describeRoute({ summary: "Clear template cache (memory and Redis)" }),
      authenticateUser({ roles: [-1] }),
      async (c) => {
        try {
          clearEmailCache(); // Clear in-memory cache
          await clearEmailRedisCache(); // Clear Redis cache
          console.info("[Email]/templates/cache cleared successfully");
          return c.json({ success: true, message: "Template cache cleared" });
        } catch (err: any) {
          return c.json({ success: false, error: String(err?.message || err) }, 500);
        }
      }
    );
};
