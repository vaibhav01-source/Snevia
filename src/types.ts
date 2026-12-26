export interface StudyTask {
  id: number;
  subject: string;
  topic: string;
  deadline: string; // YYYY-MM-DD (local date)
  completed: boolean;
}

export type TaskFilter = "all" | "pending" | "completed";
export type FocusMode = "focus" | "short" | "long";
export type AppView = "dashboard" | "tasks" | "chat";

export interface ChatActionBadge {
  type: "added" | "completed";
  label: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  actions?: ChatActionBadge[];
  isError?: boolean;
}

export interface DeadlineInfo {
  label: string;
  status: "overdue" | "today" | "upcoming";
  formattedDate: string;
  daysDiff: number;
}
