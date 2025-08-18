import app from "@repo/shared/hono/app";
import authRoutes from "@repo/auth/routes/authRoutes";
import cookieRoutes from "@repo/cookie/routes/cookieRoutes";

app.route("/auth", authRoutes);
app.route("/cookie", cookieRoutes);

export default app;
