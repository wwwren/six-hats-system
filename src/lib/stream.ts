import type { BrainstormStreamEvent } from "../types/brainstorm";

export function parseStreamEvent(raw: string): BrainstormStreamEvent {
  const parsed = JSON.parse(raw) as BrainstormStreamEvent;

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Invalid stream event payload");
  }

  const event = parsed as Partial<BrainstormStreamEvent> & {
    type?: string;
  };

  switch (event.type) {
    case "session.started":
      if (typeof event.sessionId === "string" && typeof event.brief === "string") {
        return event as Extract<BrainstormStreamEvent, { type: "session.started" }>;
      }
      break;
    case "round.started":
      if (
        typeof event.sessionId === "string" &&
        (event.round === 1 || event.round === 2 || event.round === 3) &&
        typeof event.hatId === "string"
      ) {
        return event as Extract<BrainstormStreamEvent, { type: "round.started" }>;
      }
      break;
    case "node.created":
      if (typeof event.sessionId === "string" && event.node) {
        return event as Extract<BrainstormStreamEvent, { type: "node.created" }>;
      }
      break;
    case "edge.created":
      if (typeof event.sessionId === "string" && event.edge) {
        return event as Extract<BrainstormStreamEvent, { type: "edge.created" }>;
      }
      break;
    case "session.completed":
      if (
        typeof event.sessionId === "string" &&
        typeof event.completedAt === "string"
      ) {
        return event as Extract<BrainstormStreamEvent, { type: "session.completed" }>;
      }
      break;
    case "session.error":
      if (typeof event.sessionId === "string" && typeof event.message === "string") {
        return event as Extract<BrainstormStreamEvent, { type: "session.error" }>;
      }
      break;
    default:
      break;
  }

  throw new Error("Invalid stream event payload");
}
