const express = require("express");
const { param, query } = require("express-validator");
const { getAllActivity, getTicketActivity } = require("../controllers/activityController");
const { protect, authorize } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");

const router = express.Router();

const ACTIONS = ["TICKET_CREATED", "TICKET_UPDATED", "STATUS_CHANGED", "COMMENT_ADDED", "TICKET_RESOLVED"];

const listRules = [
  query("ticket").optional().isMongoId().withMessage("Invalid ticket ID"),
  query("action").optional().isIn(ACTIONS).withMessage("Invalid action filter"),
  query("page").optional().isInt({ min: 1 }).withMessage("Page must be 1 or more"),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("Limit must be between 1 and 100"),
];

router.use(protect);

// Admin only: everything that happened in the system
router.get("/", authorize("admin"), listRules, validate, getAllActivity);

// Owner or admin: timeline of one ticket
router.get(
  "/ticket/:ticketId",
  param("ticketId").isMongoId().withMessage("Invalid ticket ID"),
  validate,
  getTicketActivity
);

module.exports = router;