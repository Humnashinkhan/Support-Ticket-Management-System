const mongoose = require("mongoose");

const activityLogSchema = new mongoose.Schema(
  {
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Ticket",
      required: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    action: {
      type: String,
      enum: [
        "TICKET_CREATED",
        "TICKET_UPDATED",
        "STATUS_CHANGED",
        "COMMENT_ADDED",
        "TICKET_RESOLVED",
      ],
      required: true,
    },
    details: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

activityLogSchema.index({ ticket: 1, createdAt: -1 });

module.exports = mongoose.model("ActivityLog", activityLogSchema);