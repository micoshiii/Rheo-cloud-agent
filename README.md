# rheo-cloud-agent

A coding agent that runs in the cloud. You send it a GitHub repo and a prompt; it clones the repo into an isolated [E2B](https://e2b.dev) sandbox and lets an LLM (via [OpenRouter](https://openrouter.ai)) explore and work on the code with `bash` and `read_file` tools. The work happens in a BullMQ worker, so the API returns immediately instead of blocking on the agent.

## Architecture

```mermaid
flowchart LR
    C["Client"] -->|"POST /chat"| B["apps/backend<br/>Express API"]
    B -->|"add job"| Q[("agent-queue<br/>Redis")]
    Q -->|"worker consumes"| A["apps/agent<br/>BullMQ worker"]
    A -->|"create + clone"| S["E2B sandbox"]
    A <-->|"chat + tool calls"| O["OpenRouter"]
```

## How a run works

```mermaid
flowchart TD
    J["Job picked up"] --> S["Start sandbox, clone repo"]
    S --> L["Call the model with tools"]
    L --> T{"Tool calls?"}
    T -->|"yes"| E["Execute tools, append results"]
    E --> K{"Context over 100k tokens?"}
    K -->|"yes"| M["Summarize history"]
    K -->|"no"| L
    M --> L
    T -->|"no"| R["Log final answer, kill sandbox"]
```

1. The backend receives `POST /chat` with `{ userName, repoName, installation_id, prompt }` and pushes it onto the `agent-queue`.
2. The worker creates a sandbox and clones `https://github.com/<userName>/<repoName>` into `home/<repoName>`.
3. The main agent loops: call the model, run any requested tools, repeat until it answers or hits 50 iterations.
4. Tools: `bash`, `read_file`, and `sub_agent` (a fresh-context agent with the same sandbox for delegated tasks).
5. Long conversations are compacted with an LLM summary once they pass 100k tokens.
6. When the agent is done, the final answer is logged and the sandbox is killed.

## Repository layout

```
apps/
├── backend/        Express API, enqueues agent jobs
└── agent/          BullMQ worker that runs the agent
packages/
└── queue/          Shared queue + Redis connection (@repo/queue)
```

`packages/ui`, `packages/eslint-config`, and `packages/typescript-config` are leftovers from the Turborepo starter.

## Getting started

Requirements: [Bun](https://bun.sh) 1.4.2, Redis running locally, an OpenRouter API key, and an E2B API key.

```bash
bun install
```

Create `apps/agent/.env`:

```bash
OPENROUTER_API_KEY=sk-or-v1-...
E2B_API_KEY=e2b_...
```

Start Redis (default `redis://localhost:6379`, configured in `packages/queue/connection.ts`), then run both apps in separate terminals:

```bash
cd apps/backend && bun run index.ts   # API on :3000
cd apps/agent   && bun run index.ts   # worker
```

Send a job:

```bash
curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{"userName":"octocat","repoName":"Hello-World","installation_id":"1","prompt":"What does this repo do?"}'
```

## Notes

- Only public repos are cloned right now (`installation_id` is accepted but unused).
- The agent's question is currently hardcoded in `apps/agent/src/prompts.ts`; the job's `prompt` field is not used yet.
- Worker concurrency is 3, so up to three sandboxes can run at once.
- Typecheck a workspace with `bunx tsc --noEmit` inside it.
