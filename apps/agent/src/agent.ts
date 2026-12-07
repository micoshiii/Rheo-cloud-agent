import type { ChatFunctionTool , ChatMessages } from "@openrouter/sdk/models";
import type { Sandbox } from "e2b";
import { MAX_CONTEXT_TOKENS } from "./config";
import { buildMainMessages , buildSubAgentMessages } from "./prompts";
import { baseTools , mainTools } from "./tools/definitions";
import { getToolResponse , type AgentContext } from "./tools/runner";
import { callLLM , summarizeMessages } from "./llm";

export async function runAgent(ctx: AgentContext, messages: ChatMessages[], tools: ChatFunctionTool[], maxIterations: number, label: string) {
  let iterationCount = 0;

  while (iterationCount < maxIterations) {
    iterationCount++;
    const response = await callLLM(messages, tools);
    const contextTokens = (response.usage?.promptTokens ?? 0) + (response.usage?.completionTokens ?? 0);
    console.log(`[${label}] Iteration ${iterationCount}: context ${contextTokens} tokens`);
    const choice = response.choices[0];

    if (!choice) {
      throw new Error('Expected the model to return a choice');
    }

    const toolCalls = choice.message.toolCalls;

    if (!toolCalls || toolCalls.length === 0) {
      return choice.message.content;
    }

    for (const toolCall of toolCalls) {
      messages.push(await getToolResponse(ctx, toolCall, tools));
    }

    if (contextTokens > MAX_CONTEXT_TOKENS) {
      await summarizeMessages(messages);
      console.log(messages);
    }
  }

  console.warn(`[${label}] Warning: Maximum iterations reached`);
  return messages[messages.length - 1]?.content;
}

export async function runSubAgent(ctx: AgentContext, task: string) {
  const subMessages: ChatMessages[] = buildSubAgentMessages(ctx.repoPath, task);

  const result = await runAgent(ctx, subMessages, baseTools, 30, 'sub-agent');
  console.log('[sub-agent] Done');
  return result ?? 'The sub-agent did not produce a result.';
}

export async function runMainAgent({ sandbox, repoPath }: { sandbox: Sandbox; repoPath: string }) {
  const ctx: AgentContext = {
    sandbox,
    repoPath,
    runSubAgent: (task) => runSubAgent(ctx, task),
  };

  const messages: ChatMessages[] = buildMainMessages(repoPath);

  const finalAnswer = await runAgent(ctx, messages, mainTools, 50, 'main');
  return finalAnswer;
}
