const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const authRoutes = require("./routes/authRoutes");              // (1) require at top
const { notFound, errorHandler } = require("./middleware/errorMiddleware");
const ticketRoutes = require("./routes/ticketRoutes");
const commentRoutes = require("./routes/commentRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const activityRoutes = require("./routes/activityRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());

if (process.env.NODE_ENV !== "production") app.use(morgan("dev"));

app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    message: { success: false, message: "Too many requests, try again later" },
  })
);

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "Helpdesk API is running" });
});

app.use("/api/auth", authRoutes);                               // (2) route mounted BEFORE notFound
app.use("/api/auth", authRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/tickets/:ticketId/comments", commentRoutes);   // before /api/tickets
app.use("/api/tickets", ticketRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/tickets/:ticketId/comments", commentRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/activity", activityRoutes);
app.use("/api/notifications", notificationRoutes);
// Error handling (must be last)
app.use(notFound);                                              // (3) these two stay at the bottom
app.use(errorHandler);

module.exports = app;

