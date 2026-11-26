const Ticket = require("../models/Ticket");
const Comment = require("../models/Comment");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const eventBus = require("../events/eventBus");
const EVENTS = require("../events/eventTypes");

// Load the ticket and make sure the current user may access it (owner or admin)
const getAccessibleTicket = async (ticketId, user) => {
  const ticket = await Ticket.findById(ticketId);
  if (!ticket) throw new ApiError(404, "Ticket not found");

  const isOwner = String(ticket.createdBy) === String(user._id);
  if (user.role !== "admin" && !isOwner) {
    throw new ApiError(403, "You do not have access to this ticket");
  }
  return ticket;
};

// @desc    Add a comment to a ticket
// @route   POST /api/tickets/:ticketId/comments
// @access  Private (ticket owner or admin)
const addComment = asyncHandler(async (req, res) => {
  const ticket = await getAccessibleTicket(req.params.ticketId, req.user);

  if (ticket.status === "closed") {
    throw new ApiError(400, "Cannot comment on a closed ticket");
  }

  const comment = await Comment.create({
    ticket: ticket._id,
    author: req.user._id, // always from the token, never from the body
    message: req.body.message,
  });

  await comment.populate("author", "name role");

  eventBus.emit(EVENTS.COMMENT_ADDED, { ticket, actor: req.user });

  res.status(201).json({ success: true, comment });
});

// @desc    Get all comments of a ticket (oldest first)
// @route   GET /api/tickets/:ticketId/comments
// @access  Private (ticket owner or admin)
const getComments = asyncHandler(async (req, res) => {
  const ticket = await getAccessibleTicket(req.params.ticketId, req.user);

  const comments = await Comment.find({ ticket: ticket._id })
    .populate("author", "name role")
    .sort({ createdAt: 1 });

  res.json({ success: true, count: comments.length, comments });
});

module.exports = { addComment, getComments };