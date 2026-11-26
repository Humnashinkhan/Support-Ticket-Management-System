const Notification = require("../models/Notification");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

// @desc    Get my notifications (newest first) and the unread count
// @route   GET /api/notifications?unread=true
// @access  Private
const getMyNotifications = asyncHandler(async (req, res) => {
  const filter = { recipient: req.user._id }; // users only ever see their own
  if (req.query.unread === "true") filter.isRead = false;

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter)
      .populate("ticket", "title status")
      .sort({ createdAt: -1 })
      .limit(50),
    Notification.countDocuments({ recipient: req.user._id, isRead: false }),
  ]);

  res.json({ success: true, unreadCount, count: notifications.length, notifications });
});

// @desc    Mark one notification as read
// @route   PATCH /api/notifications/:id/read
// @access  Private
const markAsRead = asyncHandler(async (req, res) => {
  // The recipient is part of the query, so nobody can touch someone else's notification
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { isRead: true },
    { new: true }
  );

  if (!notification) throw new ApiError(404, "Notification not found");

  res.json({ success: true, notification });
});

// @desc    Mark all my notifications as read
// @route   PATCH /api/notifications/read-all
// @access  Private
const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { recipient: req.user._id, isRead: false },
    { isRead: true }
  );

  res.json({ success: true, updated: result.modifiedCount });
});

module.exports = { getMyNotifications, markAsRead, markAllAsRead };