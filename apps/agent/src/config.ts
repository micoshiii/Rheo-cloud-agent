// Gets a required environment variable and throws an error if missing
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}. Add it to apps/agent/.env`);
  return value;
}

//to basically convert the env variable into number , eg port"3000" to 3000 ,
function number(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`${name} must be a number`);
  return value;
}

// Central configuration object containing all backend settings.
// Getters fetch values only when the properties are accessed.
export const config = {
  get hostname() {
    return process.env.HOST ?? "127.0.0.1";
  },
  get port() {
    return number("PORT", 3001);
  },
  get openRouterApiKey() {
    return required("OPENROUTER_API_KEY");
  },
  get e2bApiKey() {
    return required("E2B_API_KEY");
  },
  get model() {
    return process.env.OPENROUTER_MODEL ?? "openrouter/free";
  },
  get sandboxTimeoutMs() {
    return number("SANDBOX_TIMEOUT_MS", 30 * 60_000);
  },
  get toolTimeoutMs() {
    return number("TOOL_TIMEOUT_MS", 30_000);
  },
  get maxIterations() {
    return number("AGENT_MAX_ITERATIONS", 50);
  },
  get subAgentMaxIterations() {
    return number("SUB_AGENT_MAX_ITERATIONS", 30);
  },
  get contextLimit() {
    return number("AGENT_CONTEXT_LIMIT", 60_000);
  },
  get maxToolOutputChars() {
    return number("MAX_TOOL_OUTPUT_CHARS", 20_000);
  },
};

//Checks that all mandatory API keys are configured before startup
export function validateConfig(): void {
  void config.openRouterApiKey;
  void config.e2bApiKey;
}