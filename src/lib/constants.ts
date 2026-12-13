export const STATUSES = [
  "wishlist",
  "applied",
  "oa",
  "interview",
  "offer",
  "rejected",
] as const;

export type Status = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<Status, string> = {
  wishlist: "Wishlist",
  applied: "Applied",
  oa: "Assessment",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
};

/** Tailwind classes for stage dots. Colors are defined in globals.css. */
export const STATUS_DOT: Record<Status, string> = {
  wishlist: "bg-stage-wishlist",
  applied: "bg-stage-applied",
  oa: "bg-stage-oa",
  interview: "bg-stage-interview",
  offer: "bg-stage-offer",
  rejected: "bg-stage-rejected",
};

/** CSS color values for charts and inline styles. */
export const STATUS_COLOR: Record<Status, string> = {
  wishlist: "var(--stage-wishlist)",
  applied: "var(--stage-applied)",
  oa: "var(--stage-oa)",
  interview: "var(--stage-interview)",
  offer: "var(--stage-offer)",
  rejected: "var(--stage-rejected)",
};

/** Shown in an empty board column. */
export const STATUS_EMPTY_TEXT: Record<Status, string> = {
  wishlist: "Save roles you plan to apply to",
  applied: "Drag here once you apply",
  oa: "Drag here when an assessment arrives",
  interview: "Drag here when you get an interview",
  offer: "Drag here when you get an offer",
  rejected: "Drag here if it's a no",
};

export const REMINDER_TYPES = ["follow_up", "interview", "custom"] as const;

export type ReminderType = (typeof REMINDER_TYPES)[number];

export const REMINDER_LABELS: Record<ReminderType, string> = {
  follow_up: "Follow-up",
  interview: "Interview",
  custom: "Other",
};

export const FOLLOW_UP_DAYS = 7;
