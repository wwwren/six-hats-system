import type { CanvasNode } from "../types.js";

export interface AgentMemory {
  observations: string[];
  referencedNodeIds: string[];
  constraints: string[];
}

export function createEmptyAgentMemory(): AgentMemory {
  return {
    observations: [],
    referencedNodeIds: [],
    constraints: []
  };
}

export function appendNodeToMemory(
  memory: AgentMemory,
  node: Pick<CanvasNode, "summary" | "sourceNodeIds">
): AgentMemory {
  return {
    observations: [...memory.observations, node.summary],
    referencedNodeIds: [...new Set([...memory.referencedNodeIds, ...node.sourceNodeIds])],
    constraints: memory.constraints
  };
}
