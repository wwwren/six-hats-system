import type { HatId, HatObjective } from "../types.js";

export interface AgentTask {
  id: string;
  assignedTo: HatId;
  objective: HatObjective;
  promptContextNodeIds: string[];
  requestedBy?: HatId;
  createdAt: string;
  groupId?: string;
  status: "queued" | "running" | "done";
  dependsOnTaskIds: string[];
}

export function createAgentTask(input: {
  assignedTo: HatId;
  objective: HatObjective;
  promptContextNodeIds: string[];
  requestedBy?: HatId;
  groupId?: string;
  dependsOnTaskIds?: string[];
}): AgentTask {
  return {
    id: crypto.randomUUID(),
    assignedTo: input.assignedTo,
    objective: input.objective,
    promptContextNodeIds: input.promptContextNodeIds,
    requestedBy: input.requestedBy,
    createdAt: new Date().toISOString(),
    groupId: input.groupId,
    status: "queued",
    dependsOnTaskIds: input.dependsOnTaskIds ?? []
  };
}
