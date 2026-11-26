export const CATEGORIES = ["technical", "billing", "account", "general"];
export const PRIORITIES = ["low", "medium", "high", "urgent"];
export const STATUSES = ["open", "in_progress", "resolved", "closed"];

// "in_progress" -> "in progress"
export const label = (text) => (text ? text.replace("_", " ") : "");

export const formatDate = (date) =>
  new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  