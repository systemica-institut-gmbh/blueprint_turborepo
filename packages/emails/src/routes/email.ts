import { type App } from "@repo/shared/hono/app";
import { validator as zValidator } from "hono-openapi/zod";
import { describeRoute } from "hono-openapi";
import { authenticateUser } from "@repo/auth/middlewares";
import { sendEmailSchema } from "../schemas/email";
import { verifyTransporter } from "../processors/createTransporter";
import { sendMailWithAttachments } from "../services/email";
import { rateLimiter } from "@repo/shared/middleware/rateLimit";


export const registerEmailRoutes = (app: App) => {
  app.use(describeRoute({ tags: ["emails"] }));

  app.get(
    "/health",
    describeRoute({
      summary: "Package health check",
    }),
    (c) => c.json({ status: "ok" })
  );

  app.get(
    "/smtp-health",
    describeRoute({
      summary: "SMTP connectivity check",
      security: [{ bearerAuth: [] }],
    }),
    authenticateUser({ roles: [-1] }),
    async (c) => {
      const result = await verifyTransporter();
      if (result.success) {
        return c.json(result, 200);
      }
      // Return 500 with the verifier's message for clarity in tests/monitoring
      return c.json({ success: false, message: result.message }, 500);
    }
  );

  app.post(
    "/send",
    describeRoute({
      summary: "Send email",
    }),
    rateLimiter,
    authenticateUser({ roles: [-1] }),
    zValidator("json", sendEmailSchema),
    async (c) => {
      const body = c.req.valid("json");
      const currentUser = c.get("user");
      const userId = currentUser?.userId;

      const debug = String(process.env.SMTP_DEBUG || "").toLowerCase() === "true";
      
      if (debug) {
        const atts = (body as any)?.attachments;
        console.info("[Email]/send-with-attachments body.attachments:", Array.isArray(atts) ? atts.length : 0);
      }

      const result = await sendMailWithAttachments({ 
        userId, 
        body, 
        defaultFrom: process.env.DEFAULT_FROM_EMAIL
      });

      const { status, ...rest } = result as any;
      c.status(status as any);
      return c.json(rest);
    }
  );
};