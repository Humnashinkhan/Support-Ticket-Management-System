const express = require("express");
const { body, param, query } = require("express-validator");
const {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  deleteTicket,
} = require("../controllers/ticketController");
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");

const router = express.Router();

const CATEGORIES = ["technical", "billing", "account", "general"];
const PRIORITIES = ["low", "medium", "high", "urgent"];
const STATUSES = ["open", "in_progress", "resolved", "closed"];

const idRule = param("id").isMongoId().withMessage("Invalid ticket ID");

const createRules = [
  body("title")
    .trim()
    .notEmpty().withMessage("Title is required")
    .isLength({ max: 100 }).withMessage("Title must be at most 100 characters"),
  body("description")
    .trim()
    .notEmpty().withMessage("Description is required")
    .isLength({ max: 2000 }).withMessage("Description must be at most 2000 characters"),
  body("category").optional().isIn(CATEGORIES).withMessage(`Category must be one of: ${CATEGORIES.join(", ")}`),
  body("priority").optional().isIn(PRIORITIES).withMessage(`Priority must be one of: ${PRIORITIES.join(", ")}`),
];

const updateRules = [
  idRule,
  body("title").optional().trim().notEmpty().withMessage("Title cannot be empty").isLength({ max: 100 }),
  body("description").optional().trim().notEmpty().withMessage("Description cannot be empty").isLength({ max: 2000 }),
  body("category").optional().isIn(CATEGORIES).withMessage(`Category must be one of: ${CATEGORIES.join(", ")}`),
  body("priority").optional().isIn(PRIORITIES).withMessage(`Priority must be one of: ${PRIORITIES.join(", ")}`),
  body("status").optional().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(", ")}`),
];

const listRules = [
  query("status").optional().isIn(STATUSES).withMessage("Invalid status filter"),
  query("priority").optional().isIn(PRIORITIES).withMessage("Invalid priority filter"),
  query("category").optional().isIn(CATEGORIES).withMessage("Invalid category filter"),
  query("search").optional().isString().trim().isLength({ max: 100 }),
  query("sort").optional().isIn(["newest", "oldest", "updated"]).withMessage("Invalid sort option"),
  query("page").optional().isInt({ min: 1 }).withMessage("Page must be 1 or more"),
  query("limit").optional().isInt({ min: 1, max: 50 }).withMessage("Limit must be between 1 and 50"),
];

// Every ticket route requires login
router.use(protect);

router.route("/")
  .post(createRules, validate, createTicket)
  .get(listRules, validate, getTickets);

router.route("/:id")
  .get(idRule, validate, getTicketById)
  .put(updateRules, validate, updateTicket)
  .delete(idRule, validate, deleteTicket);

module.exports = router;