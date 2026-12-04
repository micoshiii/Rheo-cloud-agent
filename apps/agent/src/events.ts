import type { AgentEvent, AgentEventInput } from "./types";

export class EventLog {
  private seq = 0;
  private events: AgentEvent[] = [];
  private subscribers = new Set<(event: AgentEvent) => void>();

  constructor(private readonly limit = 1000) {}

  emit(input: AgentEventInput): AgentEvent {
    const event = {
      ...input,
      seq: ++this.seq,
      ts: Date.now(),
    } as AgentEvent;

    this.events.push(event);

    // Keep memory bounded. Old events fall off the front.
    if (this.events.length > this.limit) {
      this.events.shift();
    }

    for (const subscriber of this.subscribers) {
      try {
        subscriber(event);
      } catch {
        // The client disconnected while we were writing.
      }
    }

    return event;
  }

  after(seq: number): AgentEvent[] {
    return this.events.filter((event) => event.seq > seq);
  }

  subscribe(subscriber: (event: AgentEvent) => void): () => void {
    this.subscribers.add(subscriber);
    return () => {
      this.subscribers.delete(subscriber);
    };
  }
}