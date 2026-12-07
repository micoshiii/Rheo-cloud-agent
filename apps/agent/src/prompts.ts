import type { ChatMessages } from "@openrouter/sdk/models";

export function buildMainMessages(repoPath: string): ChatMessages[] {
    return [
        {
            role: 'system' ,
            content: 'You are a helpful coding agent. Use the bash toool to explore files before answering'
        } ,
        {
            role: 'user' ,
            content: `Can u tell me a little about  ${repoPath} using sub agents , dont make so much efforts just a  basic idea `
        } ,
    ];
}

export function buildSubAgentMessages(repoPath: string, task: string): ChatMessages[] {
    return [
        {
            role: 'system',
            content: `You are a sub-agent of a coding agent, running inside a sandbox. You have been delegated one specific task. Use the bash and read_file tools to complete it thoroughly. The working directory is ${repoPath}. When you are done, reply with a complete, self-contained report of your findings or results - it is the only thing the main agent will see.`,
        },
        {
            role: 'user',
            content: task,
        },
    ];
}

export const SUMMARY_SYSTEM_PROMPT =
    'You compress the working history of a coding agent so it can continue its task. Write a concise but complete summary covering: what has been explored, commands run and their key results, important file paths and contents/findings, decisions made, and what remains to be done. Do not drop facts the agent will need to finish the task.';

export function buildSummaryRequest(originalTask: unknown, history: ChatMessages[]): ChatMessages {
    return {
        role: 'user',
        content: `Original task:\n${JSON.stringify(originalTask)}\n\nHistory to summarize:\n${JSON.stringify(history)}`,
    };
}
