const Ticket = require("../models/Ticket");
const Comment = require("../models/Comment");
const Notification = require("../models/Notification");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const eventBus = require("../events/eventBus");
const EVENTS = require("../events/eventTypes");

// Escape special characters so a search like "a.*" is treated as plain text
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isAdmin = (user) => user.role === "admin";
const isOwner = (ticket, user) => String(ticket.createdBy._id || ticket.createdBy) === String(user._id);

// Load a ticket and make sure the current user may access it
const getAccessibleTicket = async (id, user) => {
  const ticket = await Ticket.findById(id);
  if (!ticket) throw new ApiError(404, "Ticket not found");
  if (!isAdmin(user) && !isOwner(ticket, user)) {
    throw new ApiError(403, "You do not have access to this ticket");
  }
  return ticket;
};

// @desc    Create a ticket
// @route   POST /api/tickets
// @access  Private
const createTicket = asyncHandler(async (req, res) => {
  const { title, description, category, priority } = req.body;

  const ticket = await Ticket.create({
    title,
    description,
    category,
    priority,
    createdBy: req.user._id, // always taken from the token, never from the body
  });

  eventBus.emit(EVENTS.TICKET_CREATED, { ticket, actor: req.user });

  res.status(201).json({ success: true, ticket });
});

// @desc    List tickets (user: own, admin: all) with filter, search, sort, pagination
// @route   GET /api/tickets?status=open&priority=high&search=login&sort=newest&page=1&limit=10
// @access  Private
const getTickets = asyncHandler(async (req, res) => {
  const { status, priority, category, search, sort } = req.query;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;

  const filter = {};

  // Data protection: normal users can only ever see their own tickets
  if (!isAdmin(req.user)) filter.createdBy = req.user._id;

  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (category) filter.category = category;

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const sortOptions = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    updated: { updatedAt: -1 },
  };

  const [tickets, total] = await Promise.all([
    Ticket.find(filter)
      .populate("createdBy", "name email")
      .sort(sortOptions[sort] || sortOptions.newest)
      .skip((page - 1) * limit)
      .limit(limit),
    Ticket.countDocuments(filter),
  ]);

  res.json({
    success: true,
    count: tickets.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    tickets,
  });
});

// @desc    Get one ticket
// @route   GET /api/tickets/:id
// @access  Private (owner or admin)
const getTicketById = asyncHandler(async (req, res) => {
  const ticket = await getAccessibleTicket(req.params.id, req.user);
  await ticket.populate("createdBy", "name email");

  res.json({ success: true, ticket });
});

// @desc    Update a ticket
// @route   PUT /api/tickets/:id
// @access  Private (owner edits details, admin edits status/priority)
const updateTicket = asyncHandler(async (req, res) => {
  const ticket = await getAccessibleTicket(req.params.id, req.user);

  // ---------- ADMIN: status and priority only ----------
  if (isAdmin(req.user)) {
    const { status, priority } = req.body;
    let statusChange = null;
    const priorityChanged = priority && priority !== ticket.priority;

    if (status && status !== ticket.status) {
      statusChange = { oldStatus: ticket.status, newStatus: status };
      ticket.status = status;
      ticket.resolvedAt = status === "resolved" ? new Date() : undefined;
    }

    let priorityDetails = "";
    if (priorityChanged) {
      priorityDetails = `Priority changed from ${ticket.priority} to ${priority}`;
      ticket.priority = priority;
    }

    if (!statusChange && !priorityChanged) {
      throw new ApiError(400, "No changes provided (send a new status or priority)");
    }

    await ticket.save();

    if (statusChange) {
      eventBus.emit(EVENTS.STATUS_CHANGED, { ticket, actor: req.user, ...statusChange });
      if (statusChange.newStatus === "resolved") {
        eventBus.emit(EVENTS.TICKET_RESOLVED, { ticket, actor: req.user });
      }
    }
    if (priorityChanged) {
      eventBus.emit(EVENTS.TICKET_UPDATED, { ticket, actor: req.user, details: priorityDetails });
    }

    return res.json({ success: true, ticket });
  }

  // ---------- USER: own ticket, only while open ----------
  if (ticket.status !== "open") {
    throw new ApiError(400, "Only open tickets can be edited");
  }

  const changedFields = [];
  ["title", "description", "category", "priority"].forEach((field) => {
    if (req.body[field] !== undefined && req.body[field] !== ticket[field]) {
      ticket[field] = req.body[field];
      changedFields.push(field);
    }
  });

  if (changedFields.length === 0) {
    throw new ApiError(400, "No changes provided");
  }

  await ticket.save();

  eventBus.emit(EVENTS.TICKET_UPDATED, {
    ticket,
    actor: req.user,
    details: `Updated: ${changedFields.join(", ")}`,
  });

  res.json({ success: true, ticket });
});

// @desc    Delete a ticket
// @route   DELETE /api/tickets/:id
// @access  Private (owner while open, or admin)
const deleteTicket = asyncHandler(async (req, res) => {
  const ticket = await getAccessibleTicket(req.params.id, req.user);

  if (!isAdmin(req.user) && ticket.status !== "open") {
    throw new ApiError(400, "Only open tickets can be deleted");
  }

  // Remove related data so nothing is left orphaned.
  // ActivityLog entries are kept on purpose as an audit trail.
  await Promise.all([
    Comment.deleteMany({ ticket: ticket._id }),
    Notification.deleteMany({ ticket: ticket._id }),
    ticket.deleteOne(),
  ]);

  res.json({ success: true, message: "Ticket deleted" });
});

module.exports = {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  deleteTicket,
};