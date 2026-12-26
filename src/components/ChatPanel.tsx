import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  PlusCircle,
  Send,
  Square,
  Trash2,
  X,
} from "lucide-react";
import type { ChatMessage, StudyTask } from "@/src/types";
import { MarkdownContent } from "@/src/components/MarkdownContent";

interface ChatPanelProps {
  messages: ChatMessage[];
  isStreaming: boolean;
  tasks: StudyTask[];
  onSend: (message: string) => void;
  onStop: () => void;
  onClear: () => void;
  variant?: "full" | "drawer";
  onClose?: () => void;
}

export function ChatPanel({
  messages,
  isStreaming,
  tasks,
  onSend,
  onStop,
  onClear,
  variant = "full",
  onClose,
}: ChatPanelProps) {
  const [input, setInput] = useState("");
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  const pendingTasks = tasks.filter((t) => !t.completed);
  const firstPending = pendingTasks.sort((a, b) => a.deadline.localeCompare(b.deadline))[0];

  const starterPrompts = [
    "Plan my study schedule for today based on my pending tasks.",
    firstPending
      ? `Break down "${firstPending.topic}" into 3 focused Pomodoro steps.`
      : "Suggest a balanced 2-hour study plan with breaks.",
    firstPending
      ? `Quiz me on ${firstPending.subject}: ${firstPending.topic} with 3 short questions.`
      : "Give me 3 tips for staying focused during long study sessions.",
    "Add a task for Chemistry — Organic reactions practice due tomorrow.",
  ];

  const submitCurrent = () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput("");
    onSend(trimmed);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitCurrent();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitCurrent();
    }
  };

  const handleTextareaChange = (value: string) => {
    setInput(value);
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
    }
  };

  const isDrawer = variant === "drawer";

  return (
    <div
      className={`flex flex-col overflow-hidden bg-[#1C1A27] ${
        isDrawer
          ? "h-full"
          : "h-[calc(100vh-140px)] min-h-[520px] rounded-2xl border border-[rgba(167,139,250,0.14)]"
      }`}
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[rgba(167,139,250,0.12)] px-5 py-4">
        <div className="min-w-0">
          <h2 className="truncate font-display text-base font-semibold text-[#F5F3FA]">
            Study Assistant
          </h2>
          <p className="truncate text-xs text-[#A5A0B2] tabular-nums">
            {pendingTasks.length} pending task{pendingTasks.length === 1 ? "" : "s"} in context
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear conversation"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(167,139,250,0.14)] bg-[#262236] px-3 py-1.5 text-xs font-medium text-[#A5A0B2] transition-colors hover:border-[#A78BFA] hover:text-[#F5F3FA]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
          {isDrawer && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Study Assistant"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[rgba(167,139,250,0.14)] bg-[#262236] text-[#A5A0B2] transition-colors hover:border-[#A78BFA] hover:text-[#F5F3FA]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Messages area */}
      <div className="snevia-scroll flex-1 overflow-y-auto px-5 py-5">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-8 text-center">
            <h3 className="font-display text-lg font-semibold text-[#F5F3FA]">
              How can I help you study today?
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-[#A5A0B2]">
              I know your saved tasks and deadlines. Ask for a study plan, topic
              explanation, quick quiz, or tell me to add a new task.
            </p>
            <div className="mt-6 grid w-full max-w-xl gap-2.5 sm:grid-cols-2">
              {starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSend(prompt)}
                  className="rounded-xl border border-[rgba(167,139,250,0.14)] bg-[#111018] p-3.5 text-left text-xs leading-relaxed text-[#D8C7FF] transition-colors hover:border-[#A78BFA]/60 hover:bg-[#262236]"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  <p className="mb-1 text-[11px] font-medium text-[#A5A0B2]">
                    {isUser ? "You" : "Snevia Assistant"}
                  </p>
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 ${
                      isUser
                        ? "bg-[#7C3AED] text-[#F5F3FA]"
                        : msg.isError
                          ? "border border-red-400/40 bg-red-950/30 text-red-200"
                          : "border border-[rgba(167,139,250,0.14)] bg-[#111018] text-[#F5F3FA]"
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">
                        {msg.content}
                      </p>
                    ) : msg.content ? (
                      msg.isError ? (
                        <p className="whitespace-pre-wrap text-sm leading-relaxed">
                          {msg.content}
                        </p>
                      ) : (
                        <MarkdownContent content={msg.content} />
                      )
                    ) : (
                      <p className="text-sm text-[#A5A0B2]">Thinking...</p>
                    )}
                  </div>

                  {msg.actions && msg.actions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {msg.actions.map((action, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4ADE80]"
                        >
                          {action.type === "added" ? (
                            <PlusCircle className="h-3.5 w-3.5" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          {action.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={scrollEndRef} />
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 border-t border-[rgba(167,139,250,0.12)] bg-[#171522] p-4"
      >
        <div className="flex items-end gap-2.5 rounded-xl border border-[rgba(167,139,250,0.18)] bg-[#111018] px-3 py-2 focus-within:border-[#A78BFA]">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => handleTextareaChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a study question, request a plan, or add a task..."
            className="snevia-scroll max-h-36 flex-1 resize-none bg-transparent py-1 text-sm text-[#F5F3FA] placeholder-[#A5A0B2]/65 focus:outline-none"
          />
          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop generating"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#262236] text-[#F5F3FA] transition-colors hover:bg-[#7C3AED]"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#7C3AED] text-[#F5F3FA] transition-colors hover:bg-[#8B4CF0] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          )}
        </div>
        <p className="mt-2 text-center text-[11px] text-[#A5A0B2]">
          Enter to send · Shift+Enter for new line
        </p>
      </form>
    </div>
  );
}
