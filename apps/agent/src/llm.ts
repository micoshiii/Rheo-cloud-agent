import type { ChatFunctionTool , ChatMessages , ChatResult } from "@openrouter/sdk/models";
import { MODEL , PINNED_MESSAGE_COUNT , openRouter } from "./config";
import { SUMMARY_SYSTEM_PROMPT , buildSummaryRequest } from "./prompts";

export async function callLLM(messages: ChatMessages[] , tools: ChatFunctionTool[]): Promise<ChatResult> {
    const result = await openRouter.chat.send({
        chatRequest: {
            model: MODEL ,
            tools,
            messages ,
            stream: false ,
        }
    });

    if(!('choices' in result)) {
        throw new Error("Expected a non-streaming response");
    }

    const choice = result.choices[0];

    if(!choice) {
        throw new Error('Expected the model to return a choice')
    }

    messages.push(choice.message);
    return result;

}

export async function summarizeMessages(messages: ChatMessages[]) {
  const pinned = messages.slice(0, PINNED_MESSAGE_COUNT);
  const history = messages.slice(PINNED_MESSAGE_COUNT);

  if (history.length === 0) {
    return;
  }

  console.log(`Summarizing ${history.length} messages...`);

  const result = await openRouter.chat.send({
    chatRequest: {
      model: MODEL,
      messages: [
        {
          role: 'system',
          content: SUMMARY_SYSTEM_PROMPT,
        },
        buildSummaryRequest(pinned[1]?.content, history),
      ],
      stream: false,
    },
  });

  if (!('choices' in result)) {
    throw new Error('Expected a non-streaming response');
  }

  const summary = result.choices[0]?.message.content;

  if (!summary) {
    throw new Error('Expected the model to return a summary');
  }

  messages.splice(PINNED_MESSAGE_COUNT, history.length, {
    role: 'user',
    content: `Summary of your progress so far (earlier messages were compacted to save context):\n\n${typeof summary === 'string' ? summary : JSON.stringify(summary)}\n\nContinue the task from here.`,
  });
}
