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
    case "orchestration.decision":
      if (
        typeof event.sessionId === "string" &&
        typeof event.hatId === "string" &&
        event.decision &&
        typeof event.decision === "object" &&
        typeof event.decision.nextHatId === "string" &&
        typeof event.decision.objective === "string" &&
        typeof event.decision.reason === "string" &&
        Array.isArray(event.decision.reasonCodes) &&
        typeof event.decision.explanation === "string" &&
        Array.isArray(event.decision.dependsOnNodeIds) &&
        Array.isArray(event.decision.candidateHatIds) &&
        Array.isArray(event.decision.candidateObjectives) &&
        Array.isArray(event.decision.scores) &&
        Array.isArray(event.decision.winningFactors) &&
        Array.isArray(event.decision.blockedCandidates) &&
        Array.isArray(event.decision.missingSignals)
      ) {
        return event as Extract<
          BrainstormStreamEvent,
          { type: "orchestration.decision" }
        >;
      }
      break;
    case "agent.task.started":
    case "agent.task.queued":
    case "agent.task.completed":
      if (
        typeof event.sessionId === "string" &&
        typeof event.hatId === "string" &&
        event.task &&
        typeof event.task === "object" &&
        typeof event.task.id === "string" &&
        typeof event.task.assignedTo === "string" &&
        typeof event.task.objective === "string" &&
        Array.isArray(event.task.promptContextNodeIds) &&
        typeof event.task.createdAt === "string" &&
        typeof event.task.status === "string" &&
        Array.isArray(event.task.dependsOnTaskIds)
      ) {
        return event as Extract<
          BrainstormStreamEvent,
          | { type: "agent.task.started" }
          | { type: "agent.task.queued" }
          | { type: "agent.task.completed" }
        >;
      }
      break;
    case "agent.state.updated":
      if (
        typeof event.sessionId === "string" &&
        typeof event.hatId === "string" &&
        event.state &&
        typeof event.state === "object" &&
        typeof event.state.id === "string" &&
        typeof event.state.status === "string" &&
        event.state.memory &&
        typeof event.state.memory === "object" &&
        Array.isArray(event.state.memory.observations) &&
        Array.isArray(event.state.memory.referencedNodeIds) &&
        Array.isArray(event.state.memory.constraints) &&
        Array.isArray(event.state.lastOutputNodeIds)
      ) {
        return event as Extract<
          BrainstormStreamEvent,
          { type: "agent.state.updated" }
        >;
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
    case "parallel.group.started":
    case "parallel.group.completed":
      if (
        typeof event.sessionId === "string" &&
        event.group &&
        typeof event.group === "object" &&
        typeof event.group.id === "string" &&
        typeof event.group.phase === "string" &&
        Array.isArray(event.group.taskIds) &&
        typeof event.group.status === "string" &&
        event.group.arbitrationHatId === "blue"
      ) {
        return event as Extract<
          BrainstormStreamEvent,
          | { type: "parallel.group.started" }
          | { type: "parallel.group.completed" }
        >;
      }
      break;
    case "arbitration.started":
      if (
        typeof event.sessionId === "string" &&
        event.hatId === "blue" &&
        typeof event.groupId === "string"
      ) {
        return event as Extract<
          BrainstormStreamEvent,
          { type: "arbitration.started" }
        >;
      }
      break;
    case "arbitration.completed":
      if (
        typeof event.sessionId === "string" &&
        event.hatId === "blue" &&
        typeof event.groupId === "string" &&
        event.result &&
        typeof event.result === "object" &&
        Array.isArray(event.result.selectedTaskIds) &&
        Array.isArray(event.result.rejectedTaskIds) &&
        Array.isArray(event.result.supportingNodeIds) &&
        Array.isArray(event.result.unresolvedSignals) &&
        typeof event.result.nextObjective === "string" &&
        typeof event.result.shouldAdvance === "boolean"
      ) {
        return event as Extract<
          BrainstormStreamEvent,
          { type: "arbitration.completed" }
        >;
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
