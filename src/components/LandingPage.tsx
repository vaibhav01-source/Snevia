import { ArrowRight, BarChart3, Clock, ListChecks, MessageSquare } from "lucide-react";
import type { StudyTask } from "@/src/types";

interface LandingPageProps {
  tasks: StudyTask[];
  sessionsCompleted: number;
  onEnterApp: (initialView?: "dashboard" | "chat") => void;
}

export function LandingPage({ tasks, sessionsCompleted, onEnterApp }: LandingPageProps) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const progressPercent = total === 0 ? 72 : Math.round((completed / total) * 100);
  const previewTasks = tasks.slice(0, 3);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-[#111018] text-[#F5F3FA]">
      {/* Clean 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[rgba(167,139,250,0.12)] bg-[#111018]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              scrollTo("hero");
            }}
            className="whitespace-nowrap shrink-0 font-display text-xl font-extrabold tracking-tight text-[#F5F3FA]"
          >
            Snevia
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#A5A0B2] md:flex">
            <a
              href="#hero"
              onClick={(e) => {
                e.preventDefault();
                scrollTo("hero");
              }}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#F5F3FA]"
            >
              Home
            </a>
            <a
              href="#features"
              onClick={(e) => {
                e.preventDefault();
                scrollTo("features");
              }}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#F5F3FA]"
            >
              Features
            </a>
            <a
              href="#about"
              onClick={(e) => {
                e.preventDefault();
                scrollTo("about");
              }}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#F5F3FA]"
            >
              About
            </a>
            <button
              type="button"
              onClick={() => onEnterApp("chat")}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#F5F3FA]"
            >
              Study Chat
            </button>
          </nav>

          <button
            type="button"
            onClick={() => onEnterApp("dashboard")}
            className="whitespace-nowrap shrink-0 rounded-xl bg-[#7C3AED] px-4 py-2 text-sm font-semibold text-[#F5F3FA] transition-colors hover:bg-[#8B4CF0]"
          >
            Get Started
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6">
        {/* Hero Split */}
        <section
          id="hero"
          className="grid items-stretch gap-12 py-16 lg:grid-cols-12 lg:py-24"
        >
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-sm font-medium text-[#A78BFA]">
              Your personal study companion
            </p>
            <h1 className="mt-3 font-display text-[clamp(2.5rem,5vw,4rem)] font-extrabold leading-[1.08] tracking-tight text-[#F5F3FA] [text-wrap:balance]">
              Turn Your Goals Into Progress.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#A5A0B2]">
              Plan your day, stay focused with a Pomodoro timer and rain ambience,
              track academic progress, and ask the built-in study chatbot whenever
              you need a plan, quiz, or quick explanation.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onEnterApp("dashboard")}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#7C3AED] px-6 py-3 text-sm font-semibold text-[#F5F3FA] transition-colors hover:bg-[#8B4CF0]"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onEnterApp("chat")}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-[rgba(167,139,250,0.3)] bg-transparent px-6 py-3 text-sm font-semibold text-[#D8C7FF] transition-colors hover:bg-[#7C3AED]/10"
              >
                Try Study Chat
              </button>
            </div>
          </div>

          {/* Live Snevia workspace preview */}
          <div className="lg:col-span-6">
            <div className="flex h-full flex-col justify-between gap-5 rounded-2xl border border-[rgba(167,139,250,0.16)] bg-[#1C1A27] p-6">
              <div>
                <div className="flex items-center justify-between border-b border-[rgba(167,139,250,0.1)] pb-3">
                  <span className="font-display text-sm font-semibold text-[#F5F3FA]">
                    Today's Study Plan
                  </span>
                  <span className="font-mono text-xs tabular-nums text-[#A5A0B2]">
                    {completed}/{total || 3} done
                  </span>
                </div>
                <ul className="mt-3 divide-y divide-[rgba(167,139,250,0.08)]">
                  {(previewTasks.length > 0
                    ? previewTasks
                    : [
                        { id: 1, subject: "Mathematics", topic: "Integrals — Chapter 5", deadline: "", completed: false },
                        { id: 2, subject: "Physics", topic: "Newton's Laws — Lab report", deadline: "", completed: false },
                        { id: 3, subject: "Web Programming", topic: "HTML & CSS basics", deadline: "", completed: true },
                      ]
                  ).map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-4 py-2.5">
                      <span
                        className={`truncate text-sm ${
                          item.completed ? "text-[#A5A0B2] line-through" : "text-[#F5F3FA]"
                        }`}
                      >
                        {item.topic}
                      </span>
                      <span className="shrink-0 text-xs text-[#A5A0B2]">
                        {item.subject}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-[rgba(167,139,250,0.1)] pt-5">
                <div>
                  <p className="text-xs text-[#A5A0B2]">Overall Progress</p>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#F5F3FA]">
                    {progressPercent}%
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#262236]">
                    <div
                      className="h-full rounded-full bg-[#7C3AED] transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
                <div className="border-l border-[rgba(167,139,250,0.1)] pl-4">
                  <p className="text-xs text-[#A5A0B2]">Focus Timer</p>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#D8C7FF]">
                    25:00
                  </p>
                  <p className="mt-2 text-xs text-[#A5A0B2] tabular-nums">
                    {sessionsCompleted} sessions completed
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="border-t border-[rgba(167,139,250,0.1)] py-20">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#F5F3FA] [text-wrap:balance]">
              Everything you need to stay on track
            </h2>
            <p className="mt-3 text-base text-[#A5A0B2]">
              Designed to keep planning, focus, progress tracking, and study help in one quiet workspace.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[rgba(167,139,250,0.14)] bg-[#1C1A27] p-6">
              <ListChecks className="h-5 w-5 text-[#A78BFA]" />
              <h3 className="mt-4 font-display text-lg font-semibold text-[#F5F3FA]">
                Smart Task Planner
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A5A0B2]">
                Organize daily study tasks by subject and deadline, filter pending work, and edit anytime.
              </p>
            </div>

            <div className="rounded-2xl border border-[rgba(167,139,250,0.14)] bg-[#1C1A27] p-6">
              <Clock className="h-5 w-5 text-[#A78BFA]" />
              <h3 className="mt-4 font-display text-lg font-semibold text-[#F5F3FA]">
                Focus Zone
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A5A0B2]">
                Run 25-minute focus blocks with automatic break suggestions and procedural rain ambience.
              </p>
            </div>

            <div className="rounded-2xl border border-[rgba(167,139,250,0.14)] bg-[#1C1A27] p-6">
              <BarChart3 className="h-5 w-5 text-[#A78BFA]" />
              <h3 className="mt-4 font-display text-lg font-semibold text-[#F5F3FA]">
                Progress Tracker
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A5A0B2]">
                Monitor completed tasks, upcoming deadlines, and focus sessions stored right on your device.
              </p>
            </div>

            <div className="rounded-2xl border border-[rgba(167,139,250,0.14)] bg-[#1C1A27] p-6">
              <MessageSquare className="h-5 w-5 text-[#A78BFA]" />
              <h3 className="mt-4 font-display text-lg font-semibold text-[#F5F3FA]">
                Study Chatbot
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A5A0B2]">
                Ask for study schedules, topic explanations, practice quizzes, or add tasks right from chat.
              </p>
            </div>
          </div>
        </section>

        {/* About */}
        <section id="about" className="border-t border-[rgba(167,139,250,0.1)] py-20">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#F5F3FA]">
              About Snevia
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#A5A0B2]">
              Snevia is a lightweight study planner built for students. Plan tasks,
              run focused sessions with a Pomodoro timer and calming rain audio,
              watch your progress grow, and chat with your task-aware study assistant
              whenever you get stuck. Your tasks and focus sessions stay saved in your browser.
            </p>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="border-t border-[rgba(167,139,250,0.1)] py-20">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-[rgba(167,139,250,0.16)] bg-[#1C1A27] p-8 sm:flex-row sm:items-center lg:p-10">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#F5F3FA] sm:text-3xl">
                Ready to make every study session count?
              </h2>
              <p className="mt-2 text-sm text-[#A5A0B2]">
                Jump straight into your dashboard with your saved tasks and study assistant.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onEnterApp("dashboard")}
              className="whitespace-nowrap shrink-0 rounded-xl bg-[#7C3AED] px-6 py-3 text-sm font-semibold text-[#F5F3FA] transition-colors hover:bg-[#8B4CF0]"
            >
              Get Started
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[rgba(167,139,250,0.1)] py-10">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-6 sm:flex-row sm:items-center">
          <div>
            <p className="font-display text-lg font-extrabold text-[#F5F3FA]">Snevia</p>
            <p className="mt-1 text-sm text-[#A5A0B2]">
              Turn Your Goals Into Progress.
            </p>
          </div>
          <nav className="flex items-center gap-6 text-sm text-[#A5A0B2]">
            <a
              href="#hero"
              onClick={(e) => {
                e.preventDefault();
                scrollTo("hero");
              }}
              className="transition-colors hover:text-[#F5F3FA]"
            >
              Home
            </a>
            <a
              href="#features"
              onClick={(e) => {
                e.preventDefault();
                scrollTo("features");
              }}
              className="transition-colors hover:text-[#F5F3FA]"
            >
              Features
            </a>
            <a
              href="#about"
              onClick={(e) => {
                e.preventDefault();
                scrollTo("about");
              }}
              className="transition-colors hover:text-[#F5F3FA]"
            >
              About
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
