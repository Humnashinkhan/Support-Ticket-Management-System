const express = require("express");
const { body, param } = require("express-validator");
const { addComment, getComments } = require("../controllers/commentController");
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");

const router = express.Router({ mergeParams: true });

const ticketIdRule = param("ticketId").isMongoId().withMessage("Invalid ticket ID");

const commentRules = [
  ticketIdRule,
  body("message")
    .trim()
    .notEmpty().withMessage("Comment cannot be empty")
    .isLength({ max: 1000 }).withMessage("Comment must be at most 1000 characters"),
];

router.use(protect);

router.route("/")
  .post(commentRules, validate, addComment)
  .get(ticketIdRule, validate, getComments);

module.exports = router;