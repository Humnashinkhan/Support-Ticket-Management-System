const ActivityLog = require("../models/ActivityLog");
const Ticket = require("../models/Ticket");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

// @desc    Global activity feed with pagination
// @route   GET /api/activity?ticket=<id>&action=STATUS_CHANGED&page=1&limit=20
// @access  Admin
const getAllActivity = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;

  const filter = {};
  if (req.query.ticket) filter.ticket = req.query.ticket;
  if (req.query.action) filter.action = req.query.action;

  const [logs, total] = await Promise.all([
    ActivityLog.find(filter)
      .populate("actor", "name role")
      .populate("ticket", "title status")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    ActivityLog.countDocuments(filter),
  ]);

  res.json({ success: true, count: logs.length, total, page, pages: Math.ceil(total / limit), logs });
});

// @desc    Activity timeline of one ticket (newest first)
// @route   GET /api/activity/ticket/:ticketId
// @access  Private (ticket owner or admin)
const getTicketActivity = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.ticketId);
  if (!ticket) throw new ApiError(404, "Ticket not found");

  const isOwner = String(ticket.createdBy) === String(req.user._id);
  if (req.user.role !== "admin" && !isOwner) {
    throw new ApiError(403, "You do not have access to this ticket");
  }

  const logs = await ActivityLog.find({ ticket: ticket._id })
    .populate("actor", "name role")
    .sort({ createdAt: -1 });

  res.json({ success: true, count: logs.length, logs });
});

module.exports = { getAllActivity, getTicketActivity };