import type { ChatFunctionTool, ChatMessages } from "@openrouter/sdk/models";
import type { Sandbox } from "e2b";
import { config } from "./config";
import { callLLM } from "./llm";
import { compactMessages } from "./summarizer";
import { runTool } from "./tools";
import type { ToolResult, Usage } from "./types";

const ZERO_USAGE: Usage = { promptTokens: 0, completionTokens: 0 };

export interface RunAgentOptions {
  sandbox: Sandbox;
  repoPath: string;
  messages: ChatMessages[];
  tools: ChatFunctionTool[];
  model: string;
  maxIterations: number;
  label: "main" | "sub";
  signal?: AbortSignal;
  runSubAgent: (task: string) => Promise<string>;
  onToolStart?: (tool: {
    id: string;
    name: string;
    args: unknown;
  }) => void;
  onToolEnd?: (
    tool: { id: string; name: string },
    result: ToolResult,
    durationMs: number,
  ) => void;
  onCompact?: (before: number, after: number) => void;
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new Error("Run cancelled");
}

function asText(content: unknown): string {
  if (typeof content === "string") return content;
  if (content == null) return "";
  return JSON.stringify(content);
}

function safeParse(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

export async function runAgent(
  opts: RunAgentOptions,
): Promise<{ answer: string; usage: Usage }> {
  let lastUsage: Usage = ZERO_USAGE;

  for (let iteration = 1; iteration <= opts.maxIterations; iteration++) {
    throwIfAborted(opts.signal);

    const response = await callLLM({
      messages: opts.messages,
      tools: opts.tools,
      model: opts.model,
      signal: opts.signal,
    });

    lastUsage = {
      promptTokens: response.usage?.promptTokens ?? 0,
      completionTokens: response.usage?.completionTokens ?? 0,
    };

    const choice = response.choices[0];
    if (!choice) throw new Error("Expected the model to return a choice");

    opts.messages.push(choice.message);

    const toolCalls = choice.message.toolCalls ?? [];
    console.log(
      `[${opts.label}] iteration ${iteration}: ${
        lastUsage.promptTokens + lastUsage.completionTokens
      } tokens`,
    );

    if (toolCalls.length === 0) {
      return { answer: asText(choice.message.content), usage: lastUsage };
    }

    for (const toolCall of toolCalls) {
      throwIfAborted(opts.signal);

      const args = safeParse(toolCall.function.arguments);
      opts.onToolStart?.({
        id: toolCall.id,
        name: toolCall.function.name,
        args,
      });

      const startedAt = Date.now();
      const result = await runTool(toolCall, {
        sandbox: opts.sandbox,
        repoPath: opts.repoPath,
        tools: opts.tools,
        runSubAgent: opts.runSubAgent,
      });

      opts.onToolEnd?.(
        { id: toolCall.id, name: toolCall.function.name },
        result,
        Date.now() - startedAt,
      );

      opts.messages.push({
        role: "tool",
        toolCallId: toolCall.id,
        content: JSON.stringify(result),
      });
    }

    if (lastUsage.promptTokens + lastUsage.completionTokens > config.contextLimit) {
      const before = opts.messages.length;
      const compacted = await compactMessages({
        messages: opts.messages,
        model: opts.model,
        signal: opts.signal,
      });
      if (compacted) opts.onCompact?.(before, opts.messages.length);
    }
  }

  console.warn(`[${opts.label}] Maximum iterations reached`);
  const last = opts.messages[opts.messages.length - 1];
  return {
    answer: last && "content" in last ? asText(last.content) : "",
    usage: lastUsage,
  };
}