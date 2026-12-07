import { OpenRouter } from "@openrouter/sdk";

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

if (!OPENROUTER_API_KEY) {
    throw new Error("Set OPENROUTER_API_KEY in apps/agent/.env");
}

if (!process.env.E2B_API_KEY) {
    throw new Error("Set E2B_API_KEY in apps/agent/.env");
}

export const openRouter = new OpenRouter({
    apiKey: OPENROUTER_API_KEY,
});

export const MODEL = "openrouter/free";

export const MAX_CONTEXT_TOKENS = 100_000;
// system prompt + original user task are always kept verbatim
export const PINNED_MESSAGE_COUNT = 2;

export const AGENT_QUEUE_NAME = "agent-queue";
export const WORKER_CONCURRENCY = 3;
