import { Hono } from "hono";
import authRoutes from "@repo/auth/routes/authRoutes.js";

const app = new Hono();

app.use("auth", authRoutes);

export default app;
