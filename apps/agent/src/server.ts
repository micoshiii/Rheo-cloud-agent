import { HttpError } from "./errors";
import {
  createSession,
  deleteSession,
  getSession,
  listSessions,
  startRun,
} from "./sessions";
import type { AgentEvent, Session } from "./types";

export function createApp() {
  return async function fetch(req: Request): Promise<Response> {
    try {
      return await route(req);
    } catch (err) {
      if (err instanceof HttpError) {
        return Response.json(
          { error: { code: err.code, message: err.message } },
          { status: err.status },
        );
      }

      console.error(err);
      return Response.json(
        { error: { code: "INTERNAL", message: "Internal server error" } },
        { status: 500 },
      );
    }
  };
}

async function route(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const parts = url.pathname.split("/").filter(Boolean);

  if (req.method === "GET" && url.pathname === "/health") {
    return Response.json({ ok: true });
  }

  if (parts[0] !== "sessions") {
    throw new HttpError(404, "NOT_FOUND", "Not found");
  }

  if (parts.length === 1) {
    if (req.method === "POST") {
      const body = await readJson<{ repoUrl?: string; model?: string }>(req);

      if (!body.repoUrl) {
        throw new HttpError(400, "INVALID_BODY", "repoUrl is required");
      }

      const session = await createSession({
        repoUrl: body.repoUrl,
        model: body.model,
      });

      return Response.json(sessionDetail(session), { status: 201 });
    }

    if (req.method === "GET") {
      return Response.json(listSessions().map(sessionSummary));
    }

    throw new HttpError(405, "METHOD_NOT_ALLOWED", "Method not allowed");
  }

  const session = getSession(parts[1]!);

  if (parts.length === 2) {
    if (req.method === "GET") {
      return Response.json(sessionDetail(session));
    }

    if (req.method === "DELETE") {
      await deleteSession(session.id);
      return new Response(null, { status: 204 });
    }
  }

  if (parts.length === 3 && parts[2] === "events" && req.method === "GET") {
    return streamEvents(session, req);
  }

  if (parts.length === 3 && parts[2] === "messages" && req.method === "POST") {
    const body = await readJson<{ content?: string }>(req);

    if (!body.content?.trim()) {
      throw new HttpError(400, "INVALID_BODY", "content is required");
    }

    const { runId } = startRun(session, body.content);

    return Response.json({ runId, status: "running" }, { status: 202 });
  }

  throw new HttpError(404, "NOT_FOUND", "Not found");
}

async function readJson<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, "INVALID_JSON", "Body must be valid JSON");
  }
}

function sessionSummary(session: Session) {
  return {
    id: session.id,
    status: session.status,
    repoUrl: session.repoUrl,
    repoPath: session.repoPath,
    model: session.model,
    createdAt: session.createdAt,
    sandboxId: session.sandbox.sandboxId,
    lastError: session.lastError,
  };
}

function sessionDetail(session: Session) {
  return {
    ...sessionSummary(session),
    messageCount: session.messages.length,
    messages: session.messages,
  };
}

function streamEvents(session: Session, req: Request): Response {
  const rawLastEventId = Number(req.headers.get("Last-Event-ID") ?? 0);
  const lastEventId = Number.isFinite(rawLastEventId) ? rawLastEventId : 0;

  let closed = false;
  let heartbeat: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: AgentEvent) => {
        if (closed) return;

        try {
          controller.enqueue(
            `id: ${event.seq}\ndata: ${JSON.stringify(event)}\n\n`,
          );
        } catch {
          closed = true;
        }
      };

      // Replay the backlog so a late client still sees the whole run.
      for (const event of session.events.after(lastEventId)) {
        send(event);
      }

      const unsubscribe = session.events.subscribe(send);

      heartbeat = setInterval(() => {
        if (!closed) {
          try {
            controller.enqueue(": ping\n\n");
          } catch {
            closed = true;
          }
        }
      }, 15_000);

      req.signal.addEventListener("abort", () => {
        closed = true;

        if (heartbeat) {
          clearInterval(heartbeat);
        }

        unsubscribe();

        try {
          controller.close();
        } catch {
          // Already closed.
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}