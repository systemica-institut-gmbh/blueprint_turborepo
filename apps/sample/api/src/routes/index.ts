import app from "@repo/shared/hono/app";
import authRoutes from "@repo/auth/routes/authRoutes";
import cookieRoutes from "@repo/cookie/routes/cookieRoutes";
import productsRoutes from "@repo/products/routes/products";

// const app = new Hono();

app.route("/auth", authRoutes);
app.route("/cookie", cookieRoutes);
app.route("/products", productsRoutes);

export default app;
