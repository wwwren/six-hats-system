import type { CanvasNode, HatId } from "../types.js";

import {
  appendNodeToMemory,
  createEmptyAgentMemory,
  type AgentMemory
} from "./agentMemory.js";
import type { AgentTask } from "./agentTask.js";

export type AgentStatus = "idle" | "running" | "waiting" | "done";

export interface AgentState {
  id: HatId;
  status: AgentStatus;
  memory: AgentMemory;
  lastTask?: AgentTask;
  lastOutputNodeIds: string[];
}

export function createAgentState(id: HatId): AgentState {
  return {
    id,
    status: "idle",
    memory: createEmptyAgentMemory(),
    lastOutputNodeIds: []
  };
}

export function markAgentRunning(
  state: AgentState,
  task: AgentTask
): AgentState {
  return {
    ...state,
    status: "running",
    lastTask: task
  };
}

export function markAgentDone(
  state: AgentState,
  task: AgentTask,
  node: Pick<CanvasNode, "id" | "summary" | "sourceNodeIds">
): AgentState {
  return {
    ...state,
    status: "done",
    lastTask: task,
    lastOutputNodeIds: [...state.lastOutputNodeIds, node.id],
    memory: appendNodeToMemory(state.memory, node)
  };
}
