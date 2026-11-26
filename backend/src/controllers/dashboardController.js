const Ticket = require("../models/Ticket");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");

// Turn [{ _id: "open", count: 3 }] into { open: 3, in_progress: 0, ... }
// so the frontend always receives every key, even when the count is 0
const toCountMap = (rows, keys) => {
  const map = {};
  keys.forEach((key) => (map[key] = 0));
  rows.forEach((row) => (map[row._id] = row.count));
  return map;
};

// @desc    Ticket statistics (user: own tickets, admin: all tickets)
// @route   GET /api/dashboard
// @access  Private
const getDashboard = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === "admin";
  const match = isAdmin ? {} : { createdBy: req.user._id };

  const group = (field) => [{ $group: { _id: `$${field}`, count: { $sum: 1 } } }];

  // $facet runs several aggregations over the same data in ONE database query
  const [stats] = await Ticket.aggregate([
    { $match: match },
    {
      $facet: {
        total: [{ $count: "count" }],
        byStatus: group("status"),
        byPriority: group("priority"),
        byCategory: group("category"),
      },
    },
  ]);

  const recentTickets = await Ticket.find(match)
    .populate("createdBy", "name email")
    .sort({ createdAt: -1 })
    .limit(5);

  const response = {
    success: true,
    total: stats.total[0] ? stats.total[0].count : 0,
    byStatus: toCountMap(stats.byStatus, ["open", "in_progress", "resolved", "closed"]),
    byPriority: toCountMap(stats.byPriority, ["low", "medium", "high", "urgent"]),
    byCategory: toCountMap(stats.byCategory, ["technical", "billing", "account", "general"]),
    recentTickets,
  };

  // Extra number that only admins need
  if (isAdmin) {
    response.totalUsers = await User.countDocuments({ role: "user" });
  }

  res.json(response);
});

module.exports = { getDashboard };