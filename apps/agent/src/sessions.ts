import type { ChatMessages } from "@openrouter/sdk/models";
import { runAgent } from "./agent";
import { config } from "./config";
import { HttpError } from "./errors";
import { EventLog } from "./events";
import { createWorkspace, destroyWorkspace } from "./sandbox";
import { baseTools, mainTools } from "./tools";
import type { Session } from "./types";

const sessions = new Map<string, Session>();

const SYSTEM_PROMPT =
  "You are a helpful coding agent. Use the bash tool to explore files before answering.";

export function listSessions(): Session[] {
  return [...sessions.values()];
}

export function getSession(id: string): Session {
  const session = sessions.get(id);

  if (!session) {
    throw new HttpError(404, "SESSION_NOT_FOUND", "Session not found");
  }

  return session;
}

export async function createSession(input: {
  repoUrl: string;
  model?: string;
}): Promise<Session> {
  const id = crypto.randomUUID();

  const { sandbox, repoPath } = await createWorkspace(id, input.repoUrl);

  const session: Session = {
    id,
    sandbox,
    repoUrl: input.repoUrl,
    repoPath,
    model: input.model ?? config.model,
    status: "ready",
    messages: [{ role: "system", content: SYSTEM_PROMPT }],
    events: new EventLog(),
    createdAt: Date.now(),
  };

  sessions.set(id, session);

  session.events.emit({
    type: "session.created",
    sessionId: id,
    sandboxId: sandbox.sandboxId,
    repoUrl: input.repoUrl,
  });

  return session;
}

export function startRun(
  session: Session,
  content: string,
): { runId: string } {
  if (session.status === "running") {
    throw new HttpError(
      409,
      "SESSION_BUSY",
      "Session already has a running task",
    );
  }

  const runId = crypto.randomUUID();
  const controller = new AbortController();

  // If the run fails or is cancelled, restore the message history so the
  // next run doesn't start from a half-finished tool-call sequence.
  const historySnapshot = JSON.parse(
    JSON.stringify(session.messages),
  ) as ChatMessages[];

  session.currentRun = { id: runId, controller };
  session.status = "running";
  session.messages.push({ role: "user", content });

  void (async () => {
    try {
      session.events.emit({ type: "run.started", runId, task: content });

      const { answer, usage } = await runAgent({
        sandbox: session.sandbox,
        repoPath: session.repoPath,
        messages: session.messages,
        tools: mainTools,
        model: session.model,
        maxIterations: config.maxIterations,
        label: "main",
        signal: controller.signal,
        runSubAgent: (task) =>
          runSubAgentForSession(session, task, runId, controller.signal),
        onToolStart: (tool) =>
          session.events.emit({
            type: "tool.start",
            runId,
            agent: "main",
            toolCallId: tool.id,
            name: tool.name,
            args: tool.args,
          }),
        onToolEnd: (tool, result, durationMs) =>
          session.events.emit({
            type: "tool.end",
            runId,
            agent: "main",
            toolCallId: tool.id,
            name: tool.name,
            result,
            durationMs,
          }),
        onCompact: (before, after) =>
          session.events.emit({
            type: "context.compacted",
            runId,
            beforeMessages: before,
            afterMessages: after,
          }),
      });

      if (controller.signal.aborted) {
        session.messages.splice(0, session.messages.length, ...historySnapshot);
        session.status = "idle";
        session.events.emit({ type: "run.cancelled", runId });
        return;
      }

      session.events.emit({ type: "assistant.message", runId, content: answer });
      session.events.emit({ type: "run.completed", runId, answer, usage });
      session.status = "idle";
    } catch (err) {
      session.messages.splice(0, session.messages.length, ...historySnapshot);

      if (controller.signal.aborted) {
        session.status = "idle";
        session.events.emit({ type: "run.cancelled", runId });
      } else {
        session.status = "error";
        session.lastError = String(err);
        session.events.emit({ type: "run.failed", runId, error: String(err) });
      }
    } finally {
      session.currentRun = undefined;
    }
  })();

  return { runId };
}

async function runSubAgentForSession(
  session: Session,
  task: string,
  runId: string,
  signal?: AbortSignal,
): Promise<string> {
  const messages: ChatMessages[] = [
    {
      role: "system",
      content: `You are a sub-agent of a coding agent, running inside a sandbox. The working directory is ${session.repoPath}. Reply with a complete, self-contained report; it is the only thing the main agent will see.`,
    },
    { role: "user", content: task },
  ];

  const { answer } = await runAgent({
    sandbox: session.sandbox,
    repoPath: session.repoPath,
    messages,
    tools: baseTools,
    model: session.model,
    maxIterations: config.subAgentMaxIterations,
    label: "sub",
    signal,
    runSubAgent: async () => "Sub-agents cannot spawn sub-agents.",
    onToolStart: (tool) =>
      session.events.emit({
        type: "tool.start",
        runId,
        agent: "sub",
        toolCallId: tool.id,
        name: tool.name,
        args: tool.args,
      }),
    onToolEnd: (tool, result, durationMs) =>
      session.events.emit({
        type: "tool.end",
        runId,
        agent: "sub",
        toolCallId: tool.id,
        name: tool.name,
        result,
        durationMs,
      }),
    onCompact: (before, after) =>
      session.events.emit({
        type: "context.compacted",
        runId,
        beforeMessages: before,
        afterMessages: after,
      }),
  });

  return answer || "The sub-agent did not produce a result.";
}

export async function deleteSession(id: string): Promise<boolean> {
  const session = sessions.get(id);

  if (!session) return false;

  session.currentRun?.controller.abort();
  session.status = "closed";
  await destroyWorkspace(session.sandbox);
  sessions.delete(id);

  return true;
}

export async function shutdownAllSessions(): Promise<void> {
  await Promise.all(
    [...sessions.values()].map(async (session) => {
      session.currentRun?.controller.abort();
      await destroyWorkspace(session.sandbox);
    }),
  );

  sessions.clear();
}