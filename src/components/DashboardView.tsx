import {
  ArrowRight,
  Check,
  CloudRain,
  MessageSquare,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { FocusMode, StudyTask } from "@/src/types";
import { FOCUS_MODES } from "@/src/hooks/useFocusTimer";
import { getDeadlineInfo } from "@/src/utils/storage";

interface FocusTimerController {
  mode: FocusMode;
  running: boolean;
  sessionsCompleted: number;
  fraction: number;
  formattedTime: string;
  motivation: string;
  toggleStartPause: () => void;
  reset: () => void;
  selectMode: (mode: FocusMode) => void;
}

interface RainController {
  playing: boolean;
  muted: boolean;
  volume: number;
  statusText: string;
  toggle: () => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
}

interface DashboardViewProps {
  tasks: StudyTask[];
  timer: FocusTimerController;
  rain: RainController;
  onAddNewTask: () => void;
  onToggleTask: (id: number) => void;
  onViewAllTasks: () => void;
  onOpenChat: (starterPrompt?: string) => void;
}

const RING_RADIUS = 84;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function DashboardView({
  tasks,
  timer,
  rain,
  onAddNewTask,
  onToggleTask,
  onViewAllTasks,
  onOpenChat,
}: DashboardViewProps) {
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const pending = total - completed;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  const upcomingTasks = tasks
    .filter((t) => !t.completed)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 4);

  const welcomeTitle =
    total === 0
      ? "Ready to plan your studies?"
      : pending === 0
        ? "All tasks completed!"
        : `You have ${pending} task${pending > 1 ? "s" : ""} to go.`;

  const welcomeSub =
    total === 0
      ? "Add your tasks and track your progress here."
      : pending === 0
        ? "Take a break — you earned it."
        : "Small steps every day lead to big results.";

  const dashOffset = RING_CIRCUMFERENCE * (1 - timer.fraction);
  const isBreak = timer.mode !== "focus";

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-[rgba(167,139,250,0.14)] bg-[#1C1A27] p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-[#A5A0B2]">{greeting}, Student!</p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#F5F3FA]">
            {welcomeTitle}
          </h1>
          <p className="mt-1 text-sm text-[#A5A0B2]">{welcomeSub}</p>
        </div>
        <button
          type="button"
          onClick={onAddNewTask}
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#7C3AED] px-4 py-2.5 text-sm font-semibold text-[#F5F3FA] transition-colors hover:bg-[#8B4CF0]"
        >
          <Plus className="h-4 w-4" />
          New Task
        </button>
      </div>

      {/* Stat Summary Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[rgba(167,139,250,0.14)] bg-[#1C1A27] p-5">
          <p className="text-xs font-medium text-[#A5A0B2]">Total Tasks</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#F5F3FA]">
            {total}
          </p>
        </div>
        <div className="rounded-2xl border border-[rgba(167,139,250,0.14)] bg-[#1C1A27] p-5">
          <p className="text-xs font-medium text-[#A5A0B2]">Completed</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#4ADE80]">
            {completed}
          </p>
        </div>
        <div className="rounded-2xl border border-[rgba(167,139,250,0.14)] bg-[#1C1A27] p-5">
          <p className="text-xs font-medium text-[#A5A0B2]">Pending</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#D8C7FF]">
            {pending}
          </p>
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Today's Tasks + Progress + Quick Chat Strip */}
        <div className="flex flex-col gap-6 lg:col-span-7">
          <div className="rounded-2xl border border-[rgba(167,139,250,0.14)] bg-[#1C1A27] p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-lg font-semibold text-[#F5F3FA]">
                Today's Tasks
              </h2>
              <button
                type="button"
                onClick={onViewAllTasks}
                className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-[#A78BFA] transition-colors hover:text-[#D8C7FF]"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {upcomingTasks.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm text-[#A5A0B2]">No pending tasks. Great job!</p>
                <button
                  type="button"
                  onClick={onAddNewTask}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#262236] px-4 py-2 text-xs font-medium text-[#F5F3FA] transition-colors hover:bg-[#7C3AED]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add a Study Task
                </button>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-[rgba(167,139,250,0.1)]">
                {upcomingTasks.map((task) => {
                  const info = getDeadlineInfo(task.deadline);
                  return (
                    <li
                      key={task.id}
                      className="flex items-start justify-between gap-4 py-3.5 first:pt-1 last:pb-0"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleTask(task.id)}
                          aria-label={`Mark ${task.topic} complete`}
                          className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[rgba(167,139,250,0.4)] text-transparent transition-colors hover:border-[#A78BFA] hover:bg-[#7C3AED]/20 hover:text-[#D8C7FF]"
                        >
                          <Check className="h-3 w-3" />
                        </button>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#F5F3FA]">
                            {task.topic}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#A5A0B2]">
                            <span>{task.subject}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{info.formattedDate}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                info.status === "overdue"
                                  ? "font-medium text-red-400"
                                  : info.status === "today"
                                    ? "font-medium text-amber-400"
                                    : "text-[#A5A0B2]"
                              }
                            >
                              {info.label}
                            </span>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Overall Progress */}
          <div className="rounded-2xl border border-[rgba(167,139,250,0.14)] bg-[#1C1A27] p-6">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-lg font-semibold text-[#F5F3FA]">
                Overall Progress
              </h2>
              <span className="font-mono text-xl font-semibold tabular-nums text-[#D8C7FF]">
                {percent}%
              </span>
            </div>
            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#262236]">
              <div
                className="h-full rounded-full bg-[#7C3AED] transition-all duration-300"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-3 text-xs text-[#A5A0B2]">
              {total === 0
                ? "Add your first task to get started."
                : `${completed} of ${total} tasks completed. Keep going!`}
            </p>
          </div>

          {/* Study Assistant Quick Launch */}
          <div className="rounded-2xl border border-[rgba(167,139,250,0.14)] bg-[#1C1A27] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#F5F3FA]">
                  Study Assistant
                </h2>
                <p className="mt-1 text-sm text-[#A5A0B2]">
                  Plan today's schedule, get explanations, or turn goals into tasks right inside Snevia.
                </p>
              </div>
              <MessageSquare className="h-5 w-5 shrink-0 text-[#A78BFA]" />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onOpenChat("Plan my study schedule for today based on my pending tasks.")}
                className="rounded-xl bg-[#262236] px-3.5 py-2 text-xs font-medium text-[#D8C7FF] transition-colors hover:bg-[#7C3AED]/30"
              >
                Plan my day
              </button>
              <button
                type="button"
                onClick={() => onOpenChat("Quiz me on my next upcoming study topic with 3 short questions.")}
                className="rounded-xl bg-[#262236] px-3.5 py-2 text-xs font-medium text-[#D8C7FF] transition-colors hover:bg-[#7C3AED]/30"
              >
                Quiz me
              </button>
              <button
                type="button"
                onClick={() => onOpenChat("Break down my most urgent pending task into 3 small Pomodoro steps.")}
                className="rounded-xl bg-[#262236] px-3.5 py-2 text-xs font-medium text-[#D8C7FF] transition-colors hover:bg-[#7C3AED]/30"
              >
                Break down a task
              </button>
            </div>
          </div>
        </div>

        {/* Right: Focus Zone + Rain Ambience */}
        <div className="flex flex-col rounded-2xl border border-[rgba(167,139,250,0.14)] bg-[#1C1A27] p-6 lg:col-span-5">
          <h2 className="font-display text-lg font-semibold text-[#F5F3FA]">
            Focus Zone
          </h2>

          {/* Mode Selector (active state strictly bound to timer.mode) */}
          <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-[#111018] p-1">
            {(Object.keys(FOCUS_MODES) as FocusMode[]).map((key) => {
              const active = timer.mode === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => timer.selectMode(key)}
                  className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[#7C3AED] text-[#F5F3FA]"
                      : "text-[#A5A0B2] hover:text-[#F5F3FA]"
                  }`}
                >
                  {FOCUS_MODES[key].label}
                </button>
              );
            })}
          </div>

          {/* Circular Countdown Ring */}
          <div className="relative mx-auto my-6 flex h-52 w-52 items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 200 200">
              <circle
                cx="100"
                cy="100"
                r={RING_RADIUS}
                fill="none"
                stroke="#262236"
                strokeWidth="10"
              />
              <circle
                cx="100"
                cy="100"
                r={RING_RADIUS}
                fill="none"
                stroke={isBreak ? "#4ADE80" : "#7C3AED"}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={dashOffset}
                style={{ transition: "stroke-dashoffset 0.35s ease, stroke 0.25s ease" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-4xl font-semibold tabular-nums tracking-tight text-[#F5F3FA]">
                {timer.formattedTime}
              </span>
              <span className="mt-1 text-xs font-medium text-[#A5A0B2]">
                {FOCUS_MODES[timer.mode].label}
              </span>
            </div>
          </div>

          {/* Timer Controls */}
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={timer.toggleStartPause}
              className={`inline-flex min-w-[116px] items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors ${
                timer.running
                  ? "bg-[#A78BFA] text-[#171522] hover:bg-[#D8C7FF]"
                  : "bg-[#7C3AED] text-[#F5F3FA] hover:bg-[#8B4CF0]"
              }`}
            >
              {timer.running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {timer.running ? "Pause" : "Start"}
            </button>
            <button
              type="button"
              onClick={timer.reset}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[rgba(167,139,250,0.18)] bg-[#262236] px-4 py-2.5 text-sm font-medium text-[#F5F3FA] transition-colors hover:border-[#A78BFA]"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>

          <div className="mt-5 border-b border-[rgba(167,139,250,0.1)] pb-5 text-center">
            <p className="text-xs font-medium text-[#D8C7FF] tabular-nums">
              {timer.sessionsCompleted} focus session{timer.sessionsCompleted === 1 ? "" : "s"} completed
            </p>
            <p className="mt-1 text-xs text-[#A5A0B2]">{timer.motivation}</p>
          </div>

          {/* Rain Ambience */}
          <div className="mt-5">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                  rain.playing
                    ? "bg-[#7C3AED]/25 text-[#D8C7FF]"
                    : "bg-[#262236] text-[#A5A0B2]"
                }`}
              >
                <CloudRain className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#F5F3FA]">Rain Ambience</p>
                <p className="text-xs text-[#A5A0B2]">{rain.statusText}</p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={rain.toggle}
                aria-label={rain.playing ? "Pause rain" : "Play rain"}
                className="inline-flex min-w-[84px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#7C3AED] px-3.5 py-2 text-xs font-semibold text-[#F5F3FA] transition-colors hover:bg-[#8B4CF0]"
              >
                {rain.playing ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    Play
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={rain.toggleMute}
                aria-label={rain.muted ? "Unmute rain" : "Mute rain"}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[rgba(167,139,250,0.14)] bg-[#262236] text-[#A5A0B2] transition-colors hover:border-[#A78BFA] hover:text-[#F5F3FA]"
              >
                {rain.muted || !rain.playing ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>

              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={rain.volume}
                onChange={(e) => rain.setVolume(Number(e.target.value))}
                aria-label="Rain volume"
                className="snevia-range w-full"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
