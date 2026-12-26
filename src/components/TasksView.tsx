import { type FormEvent, type RefObject, useMemo, useState } from "react";
import { Check, Pencil, Plus, Save, Search, Trash2, X } from "lucide-react";
import type { StudyTask, TaskFilter } from "@/src/types";
import { getDeadlineInfo, getTodayLocal } from "@/src/utils/storage";

interface TasksViewProps {
  tasks: StudyTask[];
  editingId: number | null;
  subjectInputRef?: RefObject<HTMLInputElement | null>;
  onAddTask: (data: { subject: string; topic: string; deadline: string }) => void;
  onUpdateTask: (id: number, data: { subject: string; topic: string; deadline: string }) => void;
  onStartEdit: (task: StudyTask) => void;
  onCancelEdit: () => void;
  onToggleTask: (id: number) => void;
  onDeleteTask: (id: number) => void;
  formSubject: string;
  formTopic: string;
  formDeadline: string;
  setFormSubject: (v: string) => void;
  setFormTopic: (v: string) => void;
  setFormDeadline: (v: string) => void;
}

export function TasksView({
  tasks,
  editingId,
  subjectInputRef,
  onAddTask,
  onUpdateTask,
  onStartEdit,
  onCancelEdit,
  onToggleTask,
  onDeleteTask,
  formSubject,
  formTopic,
  formDeadline,
  setFormSubject,
  setFormTopic,
  setFormDeadline,
}: TasksViewProps) {
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const todayLocal = getTodayLocal();

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return tasks
      .filter((t) => {
        if (filter === "pending" && t.completed) return false;
        if (filter === "completed" && !t.completed) return false;
        if (query) {
          return (
            t.subject.toLowerCase().includes(query) ||
            t.topic.toLowerCase().includes(query)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return a.deadline.localeCompare(b.deadline);
      });
  }, [tasks, filter, searchQuery]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const subject = formSubject.trim();
    const topic = formTopic.trim();
    const deadline = formDeadline;
    if (!subject || !topic || !deadline) return;

    if (editingId !== null) {
      onUpdateTask(editingId, { subject, topic, deadline });
    } else {
      onAddTask({ subject, topic, deadline });
    }
  };

  return (
    <div className="space-y-6">
      {/* Add / Edit Form Card */}
      <div
        className={`rounded-2xl border bg-[#1C1A27] p-6 transition-colors ${
          editingId !== null
            ? "border-[#A78BFA]/60"
            : "border-[rgba(167,139,250,0.14)]"
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-[#F5F3FA]">
            {editingId !== null ? "Edit Task" : "Add a Study Task"}
          </h2>
          {editingId !== null && (
            <span className="text-xs font-medium text-[#A78BFA]">
              Editing selected task
            </span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="subjectInput" className="text-xs font-medium text-[#A5A0B2]">
                Subject
              </label>
              <input
                ref={subjectInputRef}
                id="subjectInput"
                type="text"
                maxLength={40}
                required
                value={formSubject}
                onChange={(e) => setFormSubject(e.target.value)}
                placeholder="e.g. Mathematics"
                className="rounded-xl border border-[rgba(167,139,250,0.14)] bg-[#111018] px-3.5 py-2.5 text-sm text-[#F5F3FA] placeholder-[#A5A0B2]/60 transition-colors focus:border-[#A78BFA]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="topicInput" className="text-xs font-medium text-[#A5A0B2]">
                Topic
              </label>
              <input
                id="topicInput"
                type="text"
                maxLength={80}
                required
                value={formTopic}
                onChange={(e) => setFormTopic(e.target.value)}
                placeholder="e.g. Integrals — Chapter 5"
                className="rounded-xl border border-[rgba(167,139,250,0.14)] bg-[#111018] px-3.5 py-2.5 text-sm text-[#F5F3FA] placeholder-[#A5A0B2]/60 transition-colors focus:border-[#A78BFA]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="deadlineInput" className="text-xs font-medium text-[#A5A0B2]">
                Deadline
              </label>
              <input
                id="deadlineInput"
                type="date"
                min={editingId !== null ? undefined : todayLocal}
                required
                value={formDeadline}
                onChange={(e) => setFormDeadline(e.target.value)}
                className="rounded-xl border border-[rgba(167,139,250,0.14)] bg-[#111018] px-3.5 py-2.5 font-mono text-sm text-[#F5F3FA] transition-colors [color-scheme:dark] focus:border-[#A78BFA]"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
            {editingId !== null && (
              <button
                type="button"
                onClick={onCancelEdit}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(167,139,250,0.16)] bg-[#262236] px-4 py-2 text-sm font-medium text-[#F5F3FA] transition-colors hover:border-[#A78BFA]"
              >
                <X className="h-4 w-4" />
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#7C3AED] px-5 py-2 text-sm font-semibold text-[#F5F3FA] transition-colors hover:bg-[#8B4CF0]"
            >
              {editingId !== null ? (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Add Task
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Task List Card */}
      <div className="rounded-2xl border border-[rgba(167,139,250,0.14)] bg-[#1C1A27] p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[rgba(167,139,250,0.1)] pb-4 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-4">
            <h2 className="font-display text-lg font-semibold text-[#F5F3FA]">
              My Tasks
            </h2>
            <div className="flex items-center gap-1 rounded-xl bg-[#111018] p-1">
              {(["all", "pending", "completed"] as TaskFilter[]).map((key) => {
                const active = filter === key;
                const label = key.charAt(0).toUpperCase() + key.slice(1);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[#7C3AED] text-[#F5F3FA]"
                        : "text-[#A5A0B2] hover:text-[#F5F3FA]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative w-full md:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#A5A0B2]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search subject or topic"
              aria-label="Search tasks"
              className="w-full rounded-xl border border-[rgba(167,139,250,0.14)] bg-[#111018] py-2 pr-3 pl-9 text-xs text-[#F5F3FA] placeholder-[#A5A0B2]/60 transition-colors focus:border-[#A78BFA]"
            />
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#A5A0B2]">
            {searchQuery
              ? "No tasks match your search."
              : filter === "completed"
                ? "No completed tasks yet."
                : filter === "pending"
                  ? "No pending tasks. Great work!"
                  : "No tasks here yet. Add one above!"}
          </p>
        ) : (
          <ul className="divide-y divide-[rgba(167,139,250,0.08)]">
            {filteredTasks.map((task) => {
              const info = getDeadlineInfo(task.deadline);
              const isEditing = editingId === task.id;
              return (
                <li
                  key={task.id}
                  className={`flex items-center justify-between gap-4 py-4 ${
                    isEditing ? "bg-[#7C3AED]/5 -mx-3 rounded-xl px-3" : ""
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      aria-label={task.completed ? "Mark as pending" : "Mark as completed"}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        task.completed
                          ? "border-[#4ADE80] bg-[#4ADE80]/20 text-[#4ADE80]"
                          : "border-[rgba(167,139,250,0.4)] text-transparent hover:border-[#A78BFA]"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>

                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          task.completed
                            ? "text-[#A5A0B2] line-through"
                            : "text-[#F5F3FA]"
                        }`}
                      >
                        {task.topic}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#A5A0B2]">
                        <span className="text-[#D8C7FF]/90">{task.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{info.formattedDate}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            !task.completed && info.status === "overdue"
                              ? "font-medium text-red-400"
                              : !task.completed && info.status === "today"
                                ? "font-medium text-amber-400"
                                : "text-[#A5A0B2]"
                          }
                        >
                          {task.completed ? "Done" : info.label}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onStartEdit(task)}
                      aria-label={`Edit ${task.topic}`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-[rgba(167,139,250,0.12)] bg-[#262236] text-[#A5A0B2] transition-colors hover:border-[#A78BFA] hover:text-[#F5F3FA]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Delete ${task.topic}`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-[rgba(167,139,250,0.12)] bg-[#262236] text-[#A5A0B2] transition-colors hover:border-red-400/60 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
