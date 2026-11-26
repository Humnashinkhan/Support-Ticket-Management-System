const express = require("express");
const { param, query } = require("express-validator");
const {
  getMyNotifications,
  markAsRead,
  markAllAsRead,
} = require("../controllers/notificationController");
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");

const router = express.Router();

router.use(protect);

router.get(
  "/",
  query("unread").optional().isIn(["true", "false"]).withMessage("unread must be true or false"),
  validate,
  getMyNotifications
);

router.patch("/read-all", markAllAsRead);

router.patch(
  "/:id/read",
  param("id").isMongoId().withMessage("Invalid notification ID"),
  validate,
  markAsRead
);

module.exports = router;