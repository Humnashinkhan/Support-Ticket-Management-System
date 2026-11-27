const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");
const authRoutes = require("./routes/authRoutes");
const ticketRoutes = require("./routes/ticketRoutes");
const commentRoutes = require("./routes/commentRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const activityRoutes = require("./routes/activityRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const app = express();

// Needed on Render: the app sits behind a proxy
app.set("trust proxy", 1);

// Security headers
app.use(helmet());

// Allow requests only from our frontend
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));

// Parse JSON bodies
app.use(express.json());

// Request logging (dev only)
if (process.env.NODE_ENV !== "production") app.use(morgan("dev"));

// Basic rate limiting: 200 requests per 15 min per IP
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    message: { success: false, message: "Too many requests, try again later" },
  })
);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "Helpdesk API is running" });
});

// ---------- Routes (each one mounted once) ----------
app.use("/api/auth", authRoutes);
app.use("/api/tickets/:ticketId/comments", commentRoutes); // must come before /api/tickets
app.use("/api/tickets", ticketRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/activity", activityRoutes);
app.use("/api/notifications", notificationRoutes);

// Error handling (must be last)
app.use(notFound);
app.use(errorHandler);

module.exports = app;