import { type App } from "@repo/shared/hono/app";
import { validator as zValidator } from "hono-openapi/zod";
import { describeRoute } from "hono-openapi";
import { authenticateUser } from "@repo/auth/middlewares";
import { sendEmailSchema } from "../schemas/sendTemplate";
import { verifyTransporter } from "../processors/createTransporter";
import { sendMailWithAttachments } from "../services/email";

export const registerEmailRoutes = (app: App) => {
  app.use(describeRoute({ tags: ["email"] }));

  app.get(
    "/health",
    describeRoute({
      summary: "Email service health check",
    }),
    (c) => c.json({ status: "ok" })
  );

  app.get(
    "/smtp-health",
    describeRoute({
      summary: "SMTP connectivity health check",
      security: [{ bearerAuth: [] }],
    }),
    authenticateUser({ roles: [-1] }),
    async (c) => {
      const result = await verifyTransporter();
      return c.json(result, result.success ? 200 : 500);
    }
  );

  app.post(
    "/send-with-attachments",
    describeRoute({
      summary: "Send an email with attachments",
    }),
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
        senderName: body.senderName,
        defaultFrom: process.env.DEFAULT_FROM_EMAIL
      });

      return c.json(result, result.status as any); // Type assertion for Hono's status code type
    }
  );
};