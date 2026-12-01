const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const initDatabase = require("./db/init");
const authRoutes = require("./routes/auth");
const productsRoutes = require("./routes/products");
const categoriesRoutes = require("./routes/categories");
const ordersRoutes = require("./routes/orders");
const customersRoutes = require("./routes/customers");
const couponsRoutes = require("./routes/coupons");
const queriesRoutes = require("./routes/queries");
const financesRoutes = require("./routes/finances");
const cmsRoutes = require("./routes/cms");
const guestRoutes = require("./routes/guest");

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json({ limit: "50mb" }));

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", database: process.env.DB_NAME || "bhatias", timestamp: new Date().toISOString() });
});

// Mount API routes
app.use("/api/auth", authRoutes);
app.use("/api/products", productsRoutes);
app.use("/api/categories", categoriesRoutes);
app.use("/api/orders", ordersRoutes);
app.use("/api/customers", customersRoutes);
app.use("/api/coupons", couponsRoutes);
app.use("/api/queries", queriesRoutes);
app.use("/api/guest", guestRoutes);
app.use("/api", financesRoutes);
app.use("/api", cmsRoutes);

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`SB-Backend REST API running on http://localhost:${PORT} (MySQL DB: ${process.env.DB_NAME || "bhatias"})`);
    });
  })
  .catch((err) => {
    console.error("Failed to initialize database or start server:", err);
    process.exit(1);
  });
