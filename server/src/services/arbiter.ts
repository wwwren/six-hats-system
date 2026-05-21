import type { AgentTask, ArbitrationResult, CanvasNode, HatObjective } from "../types.js";

const NEXT_OBJECTIVE_BY_GROUP: Record<string, HatObjective> = {
  "group-a": "value-opportunity",
  "group-b": "synthesis-summary",
  "group-c": "prd-recommendation"
};

export function arbitrateParallelGroup(
  groupId: string,
  tasks: AgentTask[],
  nodes: CanvasNode[]
): ArbitrationResult {
  return {
    groupId,
    selectedTaskIds: tasks.map((task) => task.id),
    rejectedTaskIds: [],
    supportingNodeIds: nodes.map((node) => node.id),
    unresolvedSignals: [],
    nextObjective: NEXT_OBJECTIVE_BY_GROUP[groupId] ?? "prd-recommendation",
    shouldAdvance: true
  };
}
