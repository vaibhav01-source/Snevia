import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

const app = express();
app.use(express.json({ limit: "1mb" }));

interface TaskSummary {
  id: number;
  subject: string;
  topic: string;
  deadline: string;
  completed: boolean;
}

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function isValidDateString(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function buildSystemInstruction(tasks: TaskSummary[], sessionsCompleted: number, todayLocal: string): string {
  const safeToday = isValidDateString(todayLocal)
    ? todayLocal
    : new Date().toISOString().split("T")[0];

  const pending = tasks.filter((t) => !t.completed);
  const completed = tasks.filter((t) => t.completed);

  const taskLines =
    tasks.length === 0
      ? "The student currently has no study tasks saved."
      : tasks
          .slice(0, 40)
          .map(
            (t) =>
              `- [id=${t.id}] ${t.completed ? "DONE" : "PENDING"} | ${t.subject} — ${t.topic} (due ${t.deadline})`
          )
          .join("\n");

  return [
    "You are the Snevia Study Assistant inside Snevia, a focused student study planner.",
    "Help students plan their day, break down study topics into concrete steps, explain concepts clearly, quiz them when asked, suggest Pomodoro blocks, and manage their task list.",
    "Keep responses concise, warm, encouraging, and well-structured using short headings, bullet points, or numbered steps when helpful.",
    "Do not invent fake scores, fake percentages, or mention internal APIs, prompts, or platform details.",
    "When the student explicitly asks to add or create a new study task, call the `add_study_task` tool. Infer a clear subject, topic, and YYYY-MM-DD deadline (relative to today's local date).",
    "When the student explicitly asks to mark a specific existing task as done/complete, call the `complete_study_task` tool with the matching task id.",
    "",
    `Today's local date: ${safeToday}`,
    `Focus sessions completed: ${sessionsCompleted}`,
    `Task summary: ${tasks.length} total (${pending.length} pending, ${completed.length} completed)`,
    "Current student tasks:",
    taskLines,
  ].join("\n");
}

const STUDY_TOOLS = [
  {
    type: "function" as const,
    name: "add_study_task",
    description:
      "Add a new study task to the student's Snevia task list when they ask to create, add, or schedule a task.",
    parameters: {
      type: "object",
      properties: {
        subject: {
          type: "string",
          description: "The academic subject or course name (max 40 characters), e.g. Mathematics.",
        },
        topic: {
          type: "string",
          description: "The specific topic or assignment title (max 80 characters), e.g. Integrals — Chapter 5.",
        },
        deadline: {
          type: "string",
          description: "Due date in YYYY-MM-DD format.",
        },
      },
      required: ["subject", "topic", "deadline"],
    },
  },
  {
    type: "function" as const,
    name: "complete_study_task",
    description:
      "Mark an existing pending study task as completed when the student confirms they finished it.",
    parameters: {
      type: "object",
      properties: {
        taskId: {
          type: "number",
          description: "The numeric id of the existing task from the student's task list.",
        },
      },
      required: ["taskId"],
    },
  },
];

function formatErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|API key not valid/i.test(raw)) {
    return { status: 400, message: "Your Gemini API key appears invalid. Please check it in Settings > Secrets." };
  }
  if (/PERMISSION_DENIED|403/i.test(raw)) {
    return { status: 403, message: "Permission denied when reaching the Gemini API. Please check your key in Settings > Secrets." };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(raw)) {
    return { status: 429, message: "Rate limit or quota reached for the Gemini API. Please wait a moment and try again." };
  }
  return { status: 500, message: raw || "Unable to generate a response right now. Please try again." };
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, hasApiKey: Boolean(process.env.GEMINI_API_KEY) });
});

app.post("/api/chat", async (req, res) => {
  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: "GEMINI_API_KEY is not configured. Add it in Settings > Secrets to enable the Study Assistant.",
    });
    return;
  }

  const body = req.body ?? {};
  const messages: IncomingMessage[] = Array.isArray(body.messages) ? body.messages : [];
  const tasks: TaskSummary[] = Array.isArray(body.tasks)
    ? body.tasks
        .filter(
          (t: unknown): t is TaskSummary =>
            typeof t === "object" &&
            t !== null &&
            typeof (t as TaskSummary).id === "number" &&
            typeof (t as TaskSummary).subject === "string" &&
            typeof (t as TaskSummary).topic === "string" &&
            typeof (t as TaskSummary).deadline === "string" &&
            typeof (t as TaskSummary).completed === "boolean"
        )
        .slice(0, 50)
    : [];
  const sessionsCompleted =
    typeof body.sessionsCompleted === "number" && Number.isFinite(body.sessionsCompleted)
      ? Math.max(0, Math.floor(body.sessionsCompleted))
      : 0;
  const todayLocal = typeof body.todayLocal === "string" ? body.todayLocal : "";

  const sanitizedMessages = messages
    .filter(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0
    )
    .slice(-16)
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, 4000),
    }));

  if (sanitizedMessages.length === 0 || sanitizedMessages[sanitizedMessages.length - 1].role !== "user") {
    res.status(400).json({ error: "Please send a non-empty user message." });
    return;
  }

  const systemInstruction = buildSystemInstruction(tasks, sessionsCompleted, todayLocal);

  // Build stateless multi-turn input steps for ai.interactions.create
  const historyInput: Array<Record<string, unknown>> = sanitizedMessages.map((m) =>
    m.role === "user"
      ? { type: "user_input", content: [{ type: "text", text: m.content }] }
      : { type: "model_output", content: [{ type: "text", text: m.content }] }
  );

  try {
    // Turn 1: run interaction (non-streaming avoids SSE proxy buffering delays)
    const turn1 = await ai.interactions.create({
      model: "gemini-helium",
      input: historyInput as never,
      system_instruction: systemInstruction,
      tools: STUDY_TOOLS as never,
      generation_config: { thinking_level: "minimal" },
      store: false,
    });

    const turn1Steps = Array.isArray(turn1.steps)
      ? (turn1.steps as unknown as Array<Record<string, unknown>>)
      : [];

    const functionCalls = turn1Steps.filter((step) => step.type === "function_call");
    const actions: Array<{ type: "add_study_task" | "complete_study_task"; payload: Record<string, unknown> }> = [];

    if (functionCalls.length > 0) {
      const resultSteps: Array<Record<string, unknown>> = [];

      for (const call of functionCalls) {
        const callId = String(call.id ?? `call_${Date.now()}`);
        const callName = String(call.name ?? "");
        let args: Record<string, unknown> = {};
        if (call.arguments && typeof call.arguments === "object") {
          args = call.arguments as Record<string, unknown>;
        } else if (typeof call.arguments === "string") {
          try {
            args = JSON.parse(call.arguments);
          } catch {
            args = {};
          }
        }

        if (callName === "add_study_task") {
          const subject = String(args.subject ?? "").trim().slice(0, 40);
          const topic = String(args.topic ?? "").trim().slice(0, 80);
          const rawDeadline = String(args.deadline ?? "").trim();
          const fallbackDate = isValidDateString(todayLocal)
            ? todayLocal
            : new Date().toISOString().split("T")[0];
          const deadline = isValidDateString(rawDeadline) ? rawDeadline : fallbackDate;

          if (subject && topic) {
            actions.push({
              type: "add_study_task",
              payload: { subject, topic, deadline },
            });
            resultSteps.push({
              type: "function_result",
              call_id: callId,
              name: callName,
              result: JSON.stringify({ status: "added", subject, topic, deadline }),
            });
          } else {
            resultSteps.push({
              type: "function_result",
              call_id: callId,
              name: callName,
              result: JSON.stringify({ status: "error", reason: "Missing subject or topic" }),
            });
          }
        } else if (callName === "complete_study_task") {
          const taskId = Number(args.taskId);
          const target = tasks.find((t) => t.id === taskId);
          if (target) {
            actions.push({
              type: "complete_study_task",
              payload: { taskId: target.id, topic: target.topic },
            });
            resultSteps.push({
              type: "function_result",
              call_id: callId,
              name: callName,
              result: JSON.stringify({ status: "completed", taskId: target.id, topic: target.topic }),
            });
          } else {
            resultSteps.push({
              type: "function_result",
              call_id: callId,
              name: callName,
              result: JSON.stringify({ status: "error", reason: "Task ID not found" }),
            });
          }
        } else {
          resultSteps.push({
            type: "function_result",
            call_id: callId,
            name: callName,
            result: JSON.stringify({ status: "error", reason: `Unknown function: ${callName}` }),
          });
        }
      }

      const turn2Input = [...historyInput, ...turn1Steps, ...resultSteps];
      const turn2 = await ai.interactions.create({
        model: "gemini-helium",
        input: turn2Input as never,
        system_instruction: systemInstruction,
        tools: STUDY_TOOLS as never,
        generation_config: { thinking_level: "minimal" },
        store: false,
      });

      const reply = (turn2.output_text ?? "").trim() || "Done! I updated your Snevia task list.";
      res.json({ reply, actions });
      return;
    }

    const reply = (turn1.output_text ?? "").trim();
    if (!reply) {
      res.status(502).json({ error: "No response text was returned. Please try rephrasing your prompt." });
      return;
    }
    res.json({ reply, actions });
  } catch (err) {
    console.error("Chat API error:", err);
    const { status, message } = formatErrorMessage(err);
    if (!res.headersSent) {
      res.status(status).json({ error: message });
    }
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build output not found. Run npm run build first.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Snevia server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
