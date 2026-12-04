# @repo/agent

A session-based cloud coding agent. Each session gets an E2B sandbox with a
cloned git repository, and runs a tool-calling agent loop against OpenRouter.

## Setup

```bash
bun install
cp .env.example .env   # fill in OPENROUTER_API_KEY and E2B_API_KEY
Run the HTTP service:
bun run dev
Run the old one-shot CLI:
bun run cli https://github.com/user/repo "Explain the project"


curl -X POST http://localhost:3001/sessions \
  -H "content-type: application/json" \
  -d '{"repoUrl":"https://github.com/user/repo"}'
Watch events
curl -N http://localhost:3001/sessions/<id>/events
Events: session.created, run.started, tool.start, tool.end,
assistant.message, context.compacted, run.completed, run.failed,
run.cancelled.
Start a run
curl -X POST http://localhost:3001/sessions/<id>/messages \
  -H "content-type: application/json" \
  -d '{"content":"Summarize this repository"}'
Delete a session
curl -X DELETE http://localhost:3001/sessions/<id>

Notes
- This project uses OpenRouter free models and E2B's one-time free credit.
- Do not use it with private repositories or secrets while using free models.
- Sessions are in memory; restarting the server loses them.
- Sandboxes are killed on DELETE /sessions/:id and on SIGINT/SIGTERM.