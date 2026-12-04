import type { Status } from "@/lib/constants";
import type { ReminderType } from "@/lib/constants";

export type ApplicationCard = {
  id: string;
  company: string;
  role: string;
  status: Status;
  location: string | null;
  jobUrl: string | null;
  deadline: string | null;  // ISO string
  daysLeft: number | null;  // calculated on the server
};

export type TimelineEntry = {
  type: "created" | "status_change" | "note";
  from?: Status;
  to?: Status;
  note?: string;
  at: string;
};

export type FullApplication = {
  _id: string;
  company: string;
  role: string;
  status: Status;
  jobUrl?: string;
  description?: string;
  location?: string;
  compensation?: string;
  source?: string;
  deadline?: string | null;
  appliedAt?: string;
  notes?: string;
  recruiter?: { name?: string; email?: string; linkedin?: string };
  timeline: TimelineEntry[];
  createdAt: string;
  updatedAt: string;
};

export type ReminderItem = {
  id: string;
  title: string;
  type: ReminderType;
  company: string;
  daysLeft: number;
};

export type ReminderDoc = {
  _id: string;
  title: string;
  type: ReminderType;
  dueAt: string;
  done: boolean;
};