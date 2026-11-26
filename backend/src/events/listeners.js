const eventBus = require("./eventBus");
const EVENTS = require("./eventTypes");
const ActivityLog = require("../models/ActivityLog");
const Notification = require("../models/Notification");
const User = require("../models/User");

// ---------- Helper actions ----------

// Action 1: write one entry in the activity log
const writeLog = async ({ ticket, actor, action, details }) => {
  await ActivityLog.create({
    ticket: ticket._id,
    actor: actor._id,
    action,
    details: details || "",
  });
};

// Action 2: create in-app notifications for a list of user ids
const notify = async ({ recipientIds, ticket, actor, message }) => {
  const docs = recipientIds
    .filter((id) => String(id) !== String(actor._id)) // don't notify the actor
    .map((id) => ({ recipient: id, ticket: ticket._id, message }));

  if (docs.length > 0) await Notification.insertMany(docs);
};

const getAdminIds = async () => {
  const admins = await User.find({ role: "admin" }).select("_id");
  return admins.map((a) => a._id);
};

// ticket.createdBy may be an ObjectId or a populated user object
const getOwnerId = (ticket) => ticket.createdBy._id || ticket.createdBy;

// Safe wrapper: a failing listener must NEVER crash the app or break the API request
const safe = (handler) => async (payload) => {
  try {
    await handler(payload);
  } catch (error) {
    console.error("Event listener error:", error.message);
  }
};

// ---------- Register all listeners ----------

const registerListeners = () => {
  eventBus.on(
    EVENTS.TICKET_CREATED,
    safe(async ({ ticket, actor }) => {
      await writeLog({
        ticket,
        actor,
        action: EVENTS.TICKET_CREATED,
        details: `Ticket "${ticket.title}" created`,
      });
      await notify({
        recipientIds: await getAdminIds(),
        ticket,
        actor,
        message: `New ticket: "${ticket.title}" by ${actor.name}`,
      });
    })
  );

  eventBus.on(
    EVENTS.TICKET_UPDATED,
    safe(async ({ ticket, actor, details }) => {
      await writeLog({
        ticket,
        actor,
        action: EVENTS.TICKET_UPDATED,
        details: details || "Ticket details updated",
      });
    })
  );

    eventBus.on(
    EVENTS.STATUS_CHANGED,
    safe(async ({ ticket, actor, oldStatus, newStatus }) => {
      await writeLog({
        ticket,
        actor,
        action: EVENTS.STATUS_CHANGED,
        details: `Status changed from ${oldStatus} to ${newStatus}`,
      });

      // "resolved" already sends its own notification via TICKET_RESOLVED
      if (newStatus !== "resolved") {
        await notify({
          recipientIds: [getOwnerId(ticket)],
          ticket,
          actor,
          message: `Your ticket "${ticket.title}" is now ${newStatus.replace("_", " ")}`,
        });
      }
    })
  );

  eventBus.on(
    EVENTS.COMMENT_ADDED,
    safe(async ({ ticket, actor }) => {
      await writeLog({
        ticket,
        actor,
        action: EVENTS.COMMENT_ADDED,
        details: `${actor.name} (${actor.role}) added a comment`,
      });

      // Admin commented -> tell the owner. User commented -> tell the admins.
      const recipientIds =
        actor.role === "admin" ? [getOwnerId(ticket)] : await getAdminIds();

      await notify({
        recipientIds,
        ticket,
        actor,
        message: `New comment on "${ticket.title}" by ${actor.name}`,
      });
    })
  );

  eventBus.on(
    EVENTS.TICKET_RESOLVED,
    safe(async ({ ticket, actor }) => {
      await writeLog({
        ticket,
        actor,
        action: EVENTS.TICKET_RESOLVED,
        details: `Ticket "${ticket.title}" marked as resolved`,
      });
      await notify({
        recipientIds: [getOwnerId(ticket)],
        ticket,
        actor,
        message: `Your ticket "${ticket.title}" has been resolved`,
      });
    })
  );

  console.log("Event listeners registered");
};

module.exports = registerListeners;