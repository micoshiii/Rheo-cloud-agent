import type { ChatMessages } from "@openrouter/sdk/models";
import type { Sandbox } from "e2b";
import type { EventLog } from "./events";

export type Usage = {
  promptTokens: number;
  completionTokens: number;
};

export type ToolResult =
  | { exitCode: number; stdout: string; stderr: string }
  | { result: string }
  | { error: string };

export type SessionStatus =
  | "ready"
  | "running"
  | "idle"
  | "error"
  | "closed";

export type AgentEventInput =
  | {
      type: "session.created";
      sessionId: string;
      sandboxId: string;
      repoUrl: string;
    }
  | {
      type: "run.started";
      runId: string;
      task: string;
    }
  | {
      type: "tool.start";
      runId: string;
      agent: "main" | "sub";
      toolCallId: string;
      name: string;
      args: unknown;
    }
  | {
      type: "tool.end";
      runId: string;
      agent: "main" | "sub";
      toolCallId: string;
      name: string;
      result: ToolResult;
      durationMs: number;
    }
  | {
      type: "assistant.message";
      runId: string;
      content: string;
    }
  | {
      type: "context.compacted";
      runId: string;
      beforeMessages: number;
      afterMessages: number;
    }
  | {
      type: "run.completed";
      runId: string;
      answer: string;
      usage: Usage;
    }
  | {
      type: "run.failed";
      runId: string;
      error: string;
    }
  | {
      type: "run.cancelled";
      runId: string;
    };

export type AgentEvent = AgentEventInput & {
  seq: number;
  ts: number;
};

export interface Session {
  id: string;
  sandbox: Sandbox;
  repoUrl: string;
  repoPath: string;
  model: string;
  status: SessionStatus;
  messages: ChatMessages[];
  events: EventLog;
  currentRun?: {
    id: string;
    controller: AbortController;
  };
  createdAt: number;
  lastError?: string;
}