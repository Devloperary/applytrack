export const STATUSES = ["wishlist", "applied", "oa", "interview", "offer", "rejected"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<Status, string> = {
  wishlist: "Wishlist",
  applied: "Applied",
  oa: "Online Assessment",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
};

// Full class names written out so Tailwind can detect them
export const STATUS_DOT: Record<Status, string> = {
  wishlist: "bg-slate-400",
  applied: "bg-blue-500",
  oa: "bg-violet-500",
  interview: "bg-amber-500",
  offer: "bg-emerald-500",
  rejected: "bg-rose-500",
};

export const REMINDER_TYPES = ["follow_up", "interview", "custom"] as const;
export type ReminderType = (typeof REMINDER_TYPES)[number];

export const REMINDER_LABELS: Record<ReminderType, string> = {
  follow_up: "Follow-up",
  interview: "Interview",
  custom: "Other",
};

export const FOLLOW_UP_DAYS = 7;