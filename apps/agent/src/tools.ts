import type { ChatFunctionTool, ChatToolCall } from "@openrouter/sdk/models";
import type { Sandbox } from "e2b";
import { readFile, runBash } from "./sandbox";
import type { ToolResult } from "./types";

// Defines the basic tools available to the AI agent.
export const baseTools: ChatFunctionTool[] = [
  {
    type: "function",
    function: {
      name: "bash",
      description:
        "Run a bash command and return its stdout, stderr and exit code. Use it to explore the filesystem (ls, cat, find, grep, etc).",
      // Defines the arguments the AI must provide when calling this tool.
      parameters: {
        type: "object",
        properties: {
          command: {
            type: "string",
          },
        },
        required: ["command"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "read_file",
      description: "Reads the file at the given path",
      parameters: {
        type: "object",
        properties: {
          path: {
            type: "string",
          },
        },
        required: ["path"],
      },
    },
  },
];

// Allows the main agent to delegate complex tasks to another AI agent.
export const subAgentTool: ChatFunctionTool = {
  type: "function",
  function: {
    name: "sub_agent",
    description:
      "Delegate a difficult, self-contained task (deep investigation, multi-step analysis, tracing logic across many files) to a sub-agent. The sub-agent has its own fresh context and the same bash/read_file tools, but cannot see this conversation, so describe the task and any relevant context fully. Returns the sub-agent's final report.",
    parameters: {
      type: "object",
      properties: {
        task: {
          type: "string",
          description:
            "A complete, standalone description of what the sub-agent should do and what it should report back.",
        },
      },
      required: ["task"],
    },
  },
};

// Combines the basic tools and sub-agent tool for the main agent.
export const mainTools: ChatFunctionTool[] = [...baseTools, subAgentTool];

// Contains everything needed to execute a tool.
export interface ToolContext {
  sandbox: Sandbox;
  repoPath: string;
  tools: ChatFunctionTool[];
  runSubAgent: (task: string) => Promise<string>;
}

// Validates and executes the tool requested by the AI agent.
export async function runTool(
  toolCall: ChatToolCall,
  ctx: ToolContext,
): Promise<ToolResult> {
  // Extracts the name of the requested tool.
  const name = toolCall.function.name;

  // Ensures the requested tool is available to this agent.
  if (
    !ctx.tools.some((tool) => "function" in tool && tool.function.name === name)
  ) {
    return { error: `Unknown tool: ${name}` };
  }

  // Parses the JSON string containing the tool arguments.
  let args: unknown;
  try {
    args = JSON.parse(toolCall.function.arguments);
  } catch {
    return { error: `Invalid JSON arguments for tool ${name}` };
  }

  try {
    // Delegates the task to a sub-agent.
    if (name === "sub_agent") {
      const { task } = args as { task?: string };
      if (!task) return { error: "sub_agent requires a task" };
      return { result: await ctx.runSubAgent(task) };
    }

    // Executes a shell command inside the E2B sandbox.
    if (name === "bash") {
      const { command } = args as { command?: string };
      if (!command) return { error: "bash requires a command" };
      return await runBash(ctx.sandbox, ctx.repoPath, command);
    }

    // Reads a file from the E2B sandbox.
    if (name === "read_file") {
      const { path } = args as { path?: string };
      if (!path) return { error: "read_file requires a path" };
      return await readFile(ctx.sandbox, path);
    }

    // Handles tools that have no matching execution implementation.
    return { error: `Unknown tool: ${name}` };
  } catch (err) {
    // Converts execution exceptions into a structured error result.
    return { error: String(err) };
  }
}