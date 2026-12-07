import type { ChatContentItems , ChatFunctionTool , ChatMessages , ChatToolCall } from "@openrouter/sdk/models";
import type { Sandbox } from "e2b";
import { readFile , runBash } from "./sandbox-tools";

export type SubAgentResult = string | ChatContentItems[];

export type AgentContext = {
  sandbox: Sandbox;
  repoPath: string;
  runSubAgent: (task: string) => Promise<SubAgentResult>;
};

export async function runTool(ctx: AgentContext, toolCall: ChatToolCall, tools: ChatFunctionTool[]) {
  const name = toolCall.function.name;

  if (!tools.some((tool) => 'function' in tool && tool.function.name === name)) {
    return { exitCode: 1, stdout: '', stderr: `Unknown tool: ${name}` };
  }

  if (name === 'sub_agent') {
    const { task } = JSON.parse(toolCall.function.arguments) as { task: string };
    console.log(`Tool: SubAgent > ${task}`);
    return { result: await ctx.runSubAgent(task) };
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<{ stdout: string }>((resolve) => {
    timer = setTimeout(() => {
      console.log('timeout received');
      resolve({ stdout: 'Timeout while running the tool' });
    }, 30000);
  });

  const run = async () => {
    if (name === 'bash') {
      const { command } = JSON.parse(toolCall.function.arguments) as { command: string };
      console.log(`Tool: Bash $ ${command}`);
      return runBash(ctx.sandbox, ctx.repoPath, command);
    }
    const { path } = JSON.parse(toolCall.function.arguments) as { path: string };
    console.log(`Tool: ReadFile ${path}`);
    return readFile(ctx.sandbox, path);
     };

  try {
    return await Promise.race([run(), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export async function getToolResponse(ctx: AgentContext, toolCall: ChatToolCall, tools: ChatFunctionTool[]): Promise<ChatMessages> {
  return {
    role: 'tool',
    toolCallId: toolCall.id,
    content: JSON.stringify(await runTool(ctx, toolCall, tools)),
  };
}
