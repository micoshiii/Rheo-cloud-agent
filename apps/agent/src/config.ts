import { OpenRouter } from "@openrouter/sdk";

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

if (!OPENROUTER_API_KEY) {
    throw new Error("Set OPENROUTER_API_KEY in apps/agent/.env");
}

if (!process.env.E2B_API_KEY) {
    throw new Error("Set E2B_API_KEY in apps/agent/.env");
}

const { GITHUB_APP_ID, GITHUB_APP_PRIVATE_KEY_PATH } = process.env;

if (!GITHUB_APP_ID || !GITHUB_APP_PRIVATE_KEY_PATH) {
    throw new Error("Set GITHUB_APP_ID and GITHUB_APP_PRIVATE_KEY_PATH in apps/agent/.env");
}

export const openRouter = new OpenRouter({
    apiKey: OPENROUTER_API_KEY,
});

export const githubApp = {
    appId: GITHUB_APP_ID,
    // PEM contents of the private key downloaded from the GitHub App settings page
    privateKey: await Bun.file(GITHUB_APP_PRIVATE_KEY_PATH).text(),
};

export const MODEL = "openrouter/free";

export const MAX_CONTEXT_TOKENS = 100_000;
// system prompt + original user task are always kept verbatim
export const PINNED_MESSAGE_COUNT = 2;

export const AGENT_QUEUE_NAME = "agent-queue";
export const WORKER_CONCURRENCY = 3;
