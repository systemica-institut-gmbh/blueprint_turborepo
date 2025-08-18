import { Hono } from "hono";
import authRoutes from "@repo/auth/routes/authRoutes";
import cookieRoutes from "@repo/cookie/routes/cookieRoutes";

const app = new Hono();

app.route("/auth", authRoutes);
app.route("/cookie", cookieRoutes);

export default app;
