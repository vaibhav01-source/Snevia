import type { ChatMessage, DeadlineInfo, StudyTask } from "@/src/types";

// Preserve exact localStorage keys from the original Snevia project
export const TASKS_STORAGE_KEY = "studymate-tasks";
export const SESSIONS_STORAGE_KEY = "studymate-focus-sessions";
export const CHAT_STORAGE_KEY = "snevia-chat-history";

/** Format a Date as YYYY-MM-DD using local calendar time (avoids UTC off-by-one bug). */
export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Return local today YYYY-MM-DD. */
export function getTodayLocal(): string {
  return formatLocalDate(new Date());
}

/** Return YYYY-MM-DD offset by n days from local today. */
export function addLocalDays(days: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return formatLocalDate(d);
}

/** Compute human-readable deadline info relative to local midnight. */
export function getDeadlineInfo(deadline: string): DeadlineInfo {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const due = new Date(`${deadline}T00:00:00`);
  if (Number.isNaN(due.getTime())) {
    return {
      label: deadline,
      status: "upcoming",
      formattedDate: deadline,
      daysDiff: 0,
    };
  }

  const diff = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const formattedDate = due.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

  if (diff < 0) {
    return {
      label: `Overdue by ${Math.abs(diff)}d`,
      status: "overdue",
      formattedDate,
      daysDiff: diff,
    };
  }
  if (diff === 0) {
    return {
      label: "Due today",
      status: "today",
      formattedDate,
      daysDiff: diff,
    };
  }
  if (diff === 1) {
    return {
      label: "Due tomorrow",
      status: "upcoming",
      formattedDate,
      daysDiff: diff,
    };
  }
  return {
    label: `Due in ${diff} days`,
    status: "upcoming",
    formattedDate,
    daysDiff: diff,
  };
}

function getDefaultSampleTasks(): StudyTask[] {
  return [
    {
      id: 1,
      subject: "Mathematics",
      topic: "Integrals — Chapter 5",
      deadline: addLocalDays(3),
      completed: false,
    },
    {
      id: 2,
      subject: "Physics",
      topic: "Newton's Laws — Lab report",
      deadline: addLocalDays(1),
      completed: false,
    },
    {
      id: 3,
      subject: "Web Programming",
      topic: "HTML & CSS basics",
      deadline: addLocalDays(-1),
      completed: true,
    },
  ];
}

export function loadTasks(): StudyTask[] {
  try {
    const saved = localStorage.getItem(TASKS_STORAGE_KEY);
    if (saved === null) {
      const sample = getDefaultSampleTasks();
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(sample));
      return sample;
    }
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (t): t is StudyTask =>
        typeof t === "object" &&
        t !== null &&
        typeof t.id === "number" &&
        typeof t.subject === "string" &&
        typeof t.topic === "string" &&
        typeof t.deadline === "string" &&
        typeof t.completed === "boolean"
    );
  } catch {
    return [];
  }
}

export function saveTasks(tasks: StudyTask[]): void {
  try {
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSessions(): number {
  try {
    const val = Number(localStorage.getItem(SESSIONS_STORAGE_KEY));
    return Number.isFinite(val) && val >= 0 ? Math.floor(val) : 0;
  } catch {
    return 0;
  }
}

export function saveSessions(count: number): void {
  try {
    localStorage.setItem(SESSIONS_STORAGE_KEY, String(Math.max(0, Math.floor(count))));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadChatHistory(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (m): m is ChatMessage =>
        typeof m === "object" &&
        m !== null &&
        typeof m.id === "string" &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        typeof m.createdAt === "string"
    );
  } catch {
    return [];
  }
}

export function saveChatHistory(messages: ChatMessage[]): void {
  try {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-60)));
  } catch {
    // Ignore storage quota errors
  }
}
