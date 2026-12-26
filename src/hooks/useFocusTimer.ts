import { useCallback, useEffect, useRef, useState } from "react";
import type { FocusMode } from "@/src/types";
import { loadSessions, saveSessions } from "@/src/utils/storage";

export const FOCUS_MODES: Record<FocusMode, { label: string; minutes: number }> = {
  focus: { label: "Focus", minutes: 25 },
  short: { label: "Short Break", minutes: 5 },
  long: { label: "Long Break", minutes: 15 },
};

export const MOTIVATION_MESSAGES = [
  "One task at a time — you've got this.",
  "Small progress is still progress.",
  "Discipline is choosing what you want most.",
  "Future you will say thanks. Keep going.",
  "Deep work now, free time later.",
];

export function useFocusTimer(onToast: (message: string) => void) {
  const [mode, setMode] = useState<FocusMode>("focus");
  const [remaining, setRemaining] = useState<number>(FOCUS_MODES.focus.minutes * 60);
  const [running, setRunning] = useState<boolean>(false);
  const [sessionsCompleted, setSessionsCompleted] = useState<number>(() => loadSessions());

  const deadlineRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);
  const modeRef = useRef<FocusMode>(mode);
  const sessionsRef = useRef<number>(sessionsCompleted);
  const toastRef = useRef(onToast);

  modeRef.current = mode;
  sessionsRef.current = sessionsCompleted;
  toastRef.current = onToast;

  const clearTimer = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const completeSession = useCallback(() => {
    clearTimer();
    deadlineRef.current = null;
    setRunning(false);

    if (modeRef.current === "focus") {
      const nextCount = sessionsRef.current + 1;
      setSessionsCompleted(nextCount);
      saveSessions(nextCount);
      const nextMode: FocusMode = nextCount % 4 === 0 ? "long" : "short";
      setMode(nextMode);
      setRemaining(FOCUS_MODES[nextMode].minutes * 60);
      toastRef.current("Focus session complete! Time for a break.");
    } else {
      setMode("focus");
      setRemaining(FOCUS_MODES.focus.minutes * 60);
      toastRef.current("Break finished. Ready to focus again?");
    }
  }, [clearTimer]);

  const syncRemaining = useCallback(() => {
    if (deadlineRef.current === null) return;
    const secs = Math.max(0, Math.round((deadlineRef.current - Date.now()) / 1000));
    if (secs <= 0) {
      completeSession();
    } else {
      setRemaining(secs);
    }
  }, [completeSession]);

  const toggleStartPause = useCallback(() => {
    if (running) {
      clearTimer();
      deadlineRef.current = null;
      setRunning(false);
    } else {
      clearTimer();
      deadlineRef.current = Date.now() + remaining * 1000;
      setRunning(true);
      intervalRef.current = window.setInterval(syncRemaining, 500);
    }
  }, [running, remaining, clearTimer, syncRemaining]);

  const reset = useCallback(() => {
    clearTimer();
    deadlineRef.current = null;
    setRunning(false);
    setRemaining(FOCUS_MODES[modeRef.current].minutes * 60);
  }, [clearTimer]);

  const selectMode = useCallback(
    (nextMode: FocusMode) => {
      clearTimer();
      deadlineRef.current = null;
      setRunning(false);
      setMode(nextMode);
      setRemaining(FOCUS_MODES[nextMode].minutes * 60);
    },
    [clearTimer]
  );

  // Re-sync accurately when returning to a background tab
  useEffect(() => {
    const handleVisibility = () => {
      if (!document.hidden && deadlineRef.current !== null) {
        syncRemaining();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      clearTimer();
    };
  }, [clearTimer, syncRemaining]);

  const totalSeconds = FOCUS_MODES[mode].minutes * 60;
  const fraction = totalSeconds > 0 ? remaining / totalSeconds : 0;
  const minutesText = String(Math.floor(remaining / 60)).padStart(2, "0");
  const secondsText = String(remaining % 60).padStart(2, "0");
  const motivation = MOTIVATION_MESSAGES[sessionsCompleted % MOTIVATION_MESSAGES.length];

  return {
    mode,
    remaining,
    running,
    sessionsCompleted,
    totalSeconds,
    fraction,
    formattedTime: `${minutesText}:${secondsText}`,
    motivation,
    toggleStartPause,
    reset,
    selectMode,
  };
}
