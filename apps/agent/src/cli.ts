import type { ChatMessages } from "@openrouter/sdk/models";
import { runAgent } from "./agent";
import { config, validateConfig } from "./config";
import { createWorkspace, destroyWorkspace } from "./sandbox";
import { baseTools, mainTools } from "./tools";

validateConfig();

const repoUrl = process.argv[2] ?? process.env.REPO_URL;
const task =
  process.argv.slice(3).join(" ") ||
  process.env.TASK ||
  "Explain the structure of this repository.";

if (!repoUrl) {
  console.error("Usage: bun src/cli.ts <repoUrl> [task]");
  process.exit(1);
}

console.log("Starting sandbox...");
const { sandbox, repoPath } = await createWorkspace(
  crypto.randomUUID(),
  repoUrl,
);

try {
  const messages: ChatMessages[] = [
    {
      role: "system",
      content:
        "You are a helpful coding agent. Use the bash tool to explore files before answering.",
    },
    { role: "user", content: task },
  ];

  const runSubAgent = async (subTask: string): Promise<string> => {
    const subMessages: ChatMessages[] = [
      {
        role: "system",
        content: `You are a sub-agent of a coding agent, running inside a sandbox. Complete one delegated task thoroughly. The working directory is ${repoPath}. Reply with a self-contained report; it is the only thing the main agent will see.`,
      },
      { role: "user", content: subTask },
    ];

    const { answer } = await runAgent({
      sandbox,
      repoPath,
      messages: subMessages,
      tools: baseTools,
      model: config.model,
      maxIterations: config.subAgentMaxIterations,
      label: "sub",
      runSubAgent: async () => "Sub-agents cannot spawn sub-agents.",
    });

    return answer || "The sub-agent did not produce a result.";
  };

  const { answer } = await runAgent({
    sandbox,
    repoPath,
    messages,
    tools: mainTools,
    model: config.model,
    maxIterations: config.maxIterations,
    label: "main",
    runSubAgent,
  });

  console.log(answer);
} finally {
  await destroyWorkspace(sandbox);
  console.log("Sandbox killed");
}