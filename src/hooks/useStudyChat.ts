import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatActionBadge, ChatMessage, StudyTask } from "@/src/types";
import { getTodayLocal, loadChatHistory, saveChatHistory } from "@/src/utils/storage";

interface UseStudyChatOptions {
  tasks: StudyTask[];
  sessionsCompleted: number;
  onAddTask: (task: { subject: string; topic: string; deadline: string }) => void;
  onCompleteTask: (taskId: number) => boolean;
}

export function useStudyChat({
  tasks,
  sessionsCompleted,
  onAddTask,
  onCompleteTask,
}: UseStudyChatOptions) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadChatHistory());
  const [isStreaming, setIsStreaming] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const messagesRef = useRef(messages);
  const tasksRef = useRef(tasks);
  const sessionsRef = useRef(sessionsCompleted);
  const onAddTaskRef = useRef(onAddTask);
  const onCompleteTaskRef = useRef(onCompleteTask);

  messagesRef.current = messages;
  tasksRef.current = tasks;
  sessionsRef.current = sessionsCompleted;
  onAddTaskRef.current = onAddTask;
  onCompleteTaskRef.current = onCompleteTask;

  useEffect(() => {
    saveChatHistory(messages);
  }, [messages]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  }, []);

  const clearChat = useCallback(() => {
    stopStreaming();
    setMessages([]);
    saveChatHistory([]);
  }, [stopStreaming]);

  const sendMessage = useCallback(async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    // Cancel any previous in-flight request cleanly
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    const assistantId = `a_${Date.now() + 1}`;
    const placeholderMsg: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      createdAt: new Date().toISOString(),
      actions: [],
    };

    const historyForRequest = [...messagesRef.current.filter((m) => !m.isError), userMsg]
      .slice(-16)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg, placeholderMsg]);
    setIsStreaming(true);

    let receivedText = "";

    const patchAssistant = (updates: Partial<ChatMessage>) => {
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, ...updates } : m))
      );
    };

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: historyForRequest,
          tasks: tasksRef.current,
          sessionsCompleted: sessionsRef.current,
          todayLocal: getTodayLocal(),
        }),
      });

      if (!response.ok) {
        let errorMessage = `Request failed (${response.status}). Please try again.`;
        try {
          const data = await response.json();
          if (data?.error && typeof data.error === "string") {
            errorMessage = data.error;
          }
        } catch {
          // Use fallback status error
        }
        patchAssistant({ content: errorMessage, isError: true });
        return;
      }

      const data = await response.json();
      const actionBadges: ChatActionBadge[] = [];

      if (Array.isArray(data?.actions)) {
        for (const action of data.actions) {
          const actionType = action?.type;
          const actionPayload = action?.payload as Record<string, unknown> | undefined;
          if (actionType === "add_study_task" && actionPayload) {
            const subject = String(actionPayload.subject ?? "").trim();
            const topic = String(actionPayload.topic ?? "").trim();
            const deadline = String(actionPayload.deadline ?? "").trim();
            if (subject && topic && deadline) {
              onAddTaskRef.current({ subject, topic, deadline });
              actionBadges.push({
                type: "added",
                label: `Added task: ${subject} — ${topic}`,
              });
            }
          } else if (actionType === "complete_study_task" && actionPayload) {
            const taskId = Number(actionPayload.taskId);
            const topic = String(actionPayload.topic ?? "task");
            if (Number.isFinite(taskId) && onCompleteTaskRef.current(taskId)) {
              actionBadges.push({
                type: "completed",
                label: `Completed: ${topic}`,
              });
            }
          }
        }
      }

      receivedText = typeof data?.reply === "string" ? data.reply : "";
      if (!receivedText && actionBadges.length === 0) {
        patchAssistant({
          content: "No response text was returned. Please try rephrasing your prompt.",
          isError: true,
        });
        return;
      }

      patchAssistant({
        content: receivedText,
        actions: actionBadges,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        if (!receivedText) {
          setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        }
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : "Network error while contacting the study assistant.";
      patchAssistant({ content: message, isError: true });
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setIsStreaming(false);
      }
    }
  }, []);

  return {
    messages,
    isStreaming,
    sendMessage,
    stopStreaming,
    clearChat,
  };
}
