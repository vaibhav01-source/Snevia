import { useCallback, useEffect, useRef, useState } from "react";
import {
  Home,
  LayoutDashboard,
  ListChecks,
  Menu,
  MessageSquare,
  X,
} from "lucide-react";
import type { AppView, StudyTask } from "@/src/types";
import { getTodayLocal, loadTasks, saveTasks } from "@/src/utils/storage";
import { useFocusTimer } from "@/src/hooks/useFocusTimer";
import { useRainAudio } from "@/src/hooks/useRainAudio";
import { useStudyChat } from "@/src/hooks/useStudyChat";
import { LandingPage } from "@/src/components/LandingPage";
import { DashboardView } from "@/src/components/DashboardView";
import { TasksView } from "@/src/components/TasksView";
import { ChatPanel } from "@/src/components/ChatPanel";

export default function App() {
  const [page, setPage] = useState<"landing" | "app">("landing");
  const [activeView, setActiveView] = useState<AppView>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);

  const [tasks, setTasks] = useState<StudyTask[]>(() => loadTasks());
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formSubject, setFormSubject] = useState("");
  const [formTopic, setFormTopic] = useState("");
  const [formDeadline, setFormDeadline] = useState(() => getTodayLocal());

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const subjectInputRef = useRef<HTMLInputElement | null>(null);
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2400);
  }, []);

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const timer = useFocusTimer(showToast);
  const rain = useRainAudio();

  const handleAddTask = useCallback(
    (data: { subject: string; topic: string; deadline: string }) => {
      const newTask: StudyTask = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        subject: data.subject.trim().slice(0, 40),
        topic: data.topic.trim().slice(0, 80),
        deadline: data.deadline,
        completed: false,
      };
      setTasks((prev) => [...prev, newTask]);
      setFormSubject("");
      setFormTopic("");
      setFormDeadline(getTodayLocal());
      showToast(`Task "${newTask.topic}" added`);
    },
    [showToast]
  );

  const handleUpdateTask = useCallback(
    (id: number, data: { subject: string; topic: string; deadline: string }) => {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === id
            ? {
                ...t,
                subject: data.subject.trim().slice(0, 40),
                topic: data.topic.trim().slice(0, 80),
                deadline: data.deadline,
              }
            : t
        )
      );
      setEditingId(null);
      setFormSubject("");
      setFormTopic("");
      setFormDeadline(getTodayLocal());
      showToast("Task updated");
    },
    [showToast]
  );

  const handleStartEdit = useCallback((task: StudyTask) => {
    setEditingId(task.id);
    setFormSubject(task.subject);
    setFormTopic(task.topic);
    setFormDeadline(task.deadline);
    setActiveView("tasks");
    setSidebarOpen(false);
    window.setTimeout(() => subjectInputRef.current?.focus(), 60);
  }, []);

  const handleCancelEdit = useCallback(() => {
    setEditingId(null);
    setFormSubject("");
    setFormTopic("");
    setFormDeadline(getTodayLocal());
  }, []);

  const handleToggleTask = useCallback(
    (id: number) => {
      setTasks((prev) => {
        const target = prev.find((t) => t.id === id);
        if (target) {
          showToast(target.completed ? "Marked as pending" : "Task completed!");
        }
        return prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
      });
    },
    [showToast]
  );

  // Guard: return boolean if task existed and was marked complete (for chatbot tool)
  const handleCompleteTaskById = useCallback(
    (taskId: number): boolean => {
      const target = tasksRef.current.find((t) => t.id === taskId);
      if (!target) return false;
      if (!target.completed) {
        setTasks((prev) =>
          prev.map((t) => (t.id === taskId ? { ...t, completed: true } : t))
        );
        showToast(`Completed "${target.topic}"`);
      }
      return true;
    },
    [showToast]
  );

  const handleDeleteTask = useCallback(
    (id: number) => {
      setTasks((prev) => prev.filter((t) => t.id !== id));
      // Fix original bug: if deleting the task currently being edited, reset edit state!
      if (editingId === id) {
        handleCancelEdit();
      }
      showToast("Task deleted");
    },
    [editingId, handleCancelEdit, showToast]
  );

  const chat = useStudyChat({
    tasks,
    sessionsCompleted: timer.sessionsCompleted,
    onAddTask: handleAddTask,
    onCompleteTask: handleCompleteTaskById,
  });

  const handleEnterApp = (initialView: "dashboard" | "chat" = "dashboard") => {
    setActiveView(initialView);
    setPage("app");
    window.scrollTo(0, 0);
  };

  const handleBackToLanding = () => {
    if (rain.playing) rain.stop();
    setChatDrawerOpen(false);
    setSidebarOpen(false);
    setPage("landing");
    window.scrollTo(0, 0);
  };

  const handleSwitchView = (view: AppView) => {
    setActiveView(view);
    if (view === "chat") {
      setChatDrawerOpen(false);
    }
    setSidebarOpen(false);
  };

  const handleOpenChatWithPrompt = (starterPrompt?: string) => {
    setActiveView("chat");
    setChatDrawerOpen(false);
    if (starterPrompt) {
      void chat.sendMessage(starterPrompt);
    }
  };

  const pendingCount = tasks.filter((t) => !t.completed).length;
  const formattedToday = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  if (page === "landing") {
    return (
      <LandingPage
        tasks={tasks}
        sessionsCompleted={timer.sessionsCompleted}
        onEnterApp={handleEnterApp}
      />
    );
  }

  const navItems: Array<{ id: AppView; label: string; icon: typeof LayoutDashboard }> = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "tasks", label: "My Tasks", icon: ListChecks },
    { id: "chat", label: "Study Chat", icon: MessageSquare },
  ];

  return (
    <div className="min-h-screen bg-[#111018] text-[#F5F3FA]">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-[rgba(167,139,250,0.12)] bg-[#171522] p-5 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleBackToLanding}
              className="flex items-center gap-2.5 text-left"
              title="Back to Snevia home"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#7C3AED] font-display text-sm font-extrabold text-[#F5F3FA]">
                S
              </span>
              <span className="font-display text-lg font-extrabold tracking-tight text-[#F5F3FA]">
                Snevia
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A5A0B2] hover:bg-[#262236] hover:text-[#F5F3FA] lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="mt-8 flex flex-col gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSwitchView(item.id)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#7C3AED] text-[#F5F3FA]"
                      : "text-[#A5A0B2] hover:bg-[#262236] hover:text-[#F5F3FA]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Back to Home button */}
          <div className="mt-auto space-y-4">
            <button
              type="button"
              onClick={handleBackToLanding}
              className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#A5A0B2] transition-colors hover:bg-[#262236] hover:text-[#F5F3FA]"
            >
              <Home className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">Back to Home</span>
            </button>

            {/* Bottom Goal Card */}
            <div className="rounded-2xl border border-[rgba(167,139,250,0.14)] bg-[#1C1A27] p-4">
              <p className="text-xs font-semibold text-[#D8C7FF]">Today's goal</p>
              <p className="mt-1 text-xs leading-relaxed text-[#A5A0B2]">
                {pendingCount === 0
                  ? "All tasks done. Amazing work!"
                  : `Finish at least 1 of ${pendingCount} pending task${pendingCount === 1 ? "" : "s"}.`}
              </p>
              <button
                type="button"
                onClick={() => handleSwitchView("tasks")}
                className="mt-3 w-full rounded-xl border border-[rgba(167,139,250,0.14)] bg-[#262236] px-3 py-2 text-xs font-medium text-[#F5F3FA] transition-colors hover:border-[#A78BFA]"
              >
                View tasks
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile overlay */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/55 lg:hidden"
            aria-hidden="true"
          />
        )}

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[rgba(167,139,250,0.1)] bg-[#111018]/90 px-6 py-4 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open menu"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[rgba(167,139,250,0.14)] bg-[#1C1A27] text-[#A5A0B2] hover:text-[#F5F3FA] lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <span className="text-sm font-medium text-[#A5A0B2]">{formattedToday}</span>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <button
                type="button"
                onClick={handleBackToLanding}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[rgba(167,139,250,0.14)] bg-[#1C1A27] px-3 py-2 text-xs font-medium text-[#A5A0B2] transition-colors hover:border-[#A78BFA] hover:text-[#F5F3FA]"
              >
                <Home className="h-3.5 w-3.5" />
                Home
              </button>
              {activeView !== "chat" && (
                <button
                  type="button"
                  onClick={() => setChatDrawerOpen((prev) => !prev)}
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[rgba(167,139,250,0.2)] bg-[#1C1A27] px-3.5 py-2 text-xs font-semibold text-[#D8C7FF] transition-colors hover:border-[#A78BFA] hover:bg-[#262236]"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Ask Assistant
                </button>
              )}
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 p-6 pb-16">
            {activeView === "dashboard" && (
              <DashboardView
                tasks={tasks}
                timer={timer}
                rain={rain}
                onAddNewTask={() => {
                  setActiveView("tasks");
                  window.setTimeout(() => subjectInputRef.current?.focus(), 60);
                }}
                onToggleTask={handleToggleTask}
                onViewAllTasks={() => handleSwitchView("tasks")}
                onOpenChat={handleOpenChatWithPrompt}
              />
            )}

            {activeView === "tasks" && (
              <TasksView
                tasks={tasks}
                editingId={editingId}
                subjectInputRef={subjectInputRef}
                onAddTask={handleAddTask}
                onUpdateTask={handleUpdateTask}
                onStartEdit={handleStartEdit}
                onCancelEdit={handleCancelEdit}
                onToggleTask={handleToggleTask}
                onDeleteTask={handleDeleteTask}
                formSubject={formSubject}
                formTopic={formTopic}
                formDeadline={formDeadline}
                setFormSubject={setFormSubject}
                setFormTopic={setFormTopic}
                setFormDeadline={setFormDeadline}
              />
            )}

            {activeView === "chat" && (
              <ChatPanel
                messages={chat.messages}
                isStreaming={chat.isStreaming}
                tasks={tasks}
                onSend={chat.sendMessage}
                onStop={chat.stopStreaming}
                onClear={chat.clearChat}
                variant="full"
              />
            )}
          </main>
        </div>
      </div>

      {/* Quick-Chat Slide-Over Drawer (available from Dashboard & My Tasks) */}
      {chatDrawerOpen && activeView !== "chat" && (
        <>
          <div
            onClick={() => setChatDrawerOpen(false)}
            className="fixed inset-0 z-40 bg-black/50"
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-md border-l border-[rgba(167,139,250,0.18)] bg-[#1C1A27] shadow-2xl">
            <ChatPanel
              messages={chat.messages}
              isStreaming={chat.isStreaming}
              tasks={tasks}
              onSend={chat.sendMessage}
              onStop={chat.stopStreaming}
              onClear={chat.clearChat}
              variant="drawer"
              onClose={() => setChatDrawerOpen(false)}
            />
          </aside>
        </>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-[rgba(167,139,250,0.2)] bg-[#262236] px-5 py-2.5 text-sm font-medium text-[#F5F3FA] shadow-xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
