import { config, validateConfig } from "./config";
import { createApp } from "./server";
import { shutdownAllSessions } from "./sessions";

validateConfig();

const server = Bun.serve({
  hostname: config.hostname,
  port: config.port,
  fetch: createApp(),
});

console.log(`Agent service listening on ${server.url}`);

let shuttingDown = false;

async function shutdown(): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;

  console.log("Shutting down; killing sandboxes...");
  await shutdownAllSessions();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);