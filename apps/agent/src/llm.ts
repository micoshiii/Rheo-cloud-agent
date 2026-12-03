import { OpenRouter } from "@openrouter/sdk";
import type {
  ChatFunctionTool,
  ChatMessages,
  ChatResult,
} from "@openrouter/sdk/models";
import { config } from "./config";

// Stores the client so it can be reused across requests.
let client: OpenRouter | undefined;

// Creates the client only when first needed, so importing this file doesn't require an API key.
function getClient(): OpenRouter {
  client ??= new OpenRouter({ apiKey: config.openRouterApiKey });
  return client;
}

// Defines the inputs required to make an LLM request.
export interface CallLLMOptions {
  messages: ChatMessages[];
  tools?: ChatFunctionTool[];
  model?: string;
  signal?: AbortSignal;
}

// Sends the conversation to OpenRouter and returns the response without modifying messages.
export async function callLLM(opts: CallLLMOptions): Promise<ChatResult> {
  const result = await getClient().chat.send(
    {
      chatRequest: {
        // Uses the provided model or falls back to the configured default.
        model: opts.model ?? config.model,
        messages: opts.messages,
        tools: opts.tools,
        stream: false,
      },
    },
    // Passes the optional cancellation signal to the HTTP request.
    { fetchOptions: { signal: opts.signal } },
  );

  // Ensures the response is in the expected non-streaming format.
  if (!("choices" in result)) {
    throw new Error("Expected a non-streaming response");
  }

  // Returns the response; conversation history is managed by the agent loop.
  return result;
}