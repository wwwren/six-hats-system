import { describe, expect, it } from "vitest";

import { arbitrateParallelGroup } from "../services/arbiter.js";
import type { AgentTask, CanvasNode } from "../types.js";

describe("arbiter", () => {
  it("returns stable selected and rejected task ids for group-c arbitration", () => {
    const tasks: AgentTask[] = [
      createTask("task-green", "green", "design-direction"),
      createTask("task-black", "black", "risk-prioritization"),
      createTask("task-yellow", "yellow", "value-prioritization")
    ];
    const nodes: CanvasNode[] = [
      createNode("r3-green-2", "green", 3, "direction"),
      createNode("r3-black-3", "black", 3, "risk"),
      createNode("r3-yellow-4", "yellow", 3, "opportunity")
    ];

    const result = arbitrateParallelGroup("group-c", tasks, nodes);

    expect(result).toMatchObject({
      groupId: "group-c",
      selectedTaskIds: ["task-green", "task-black", "task-yellow"],
      rejectedTaskIds: [],
      nextObjective: "prd-recommendation",
      shouldAdvance: true,
      supportingNodeIds: ["r3-green-2", "r3-black-3", "r3-yellow-4"]
    });
  });
});

function createTask(
  id: string,
  assignedTo: AgentTask["assignedTo"],
  objective: AgentTask["objective"]
): AgentTask {
  return {
    id,
    assignedTo,
    objective,
    promptContextNodeIds: [],
    requestedBy: "blue",
    createdAt: "2026-05-21T00:00:00.000Z",
    groupId: "group-c",
    status: "done",
    dependsOnTaskIds: []
  };
}

function createNode(
  id: string,
  hatId: CanvasNode["hatId"],
  round: CanvasNode["round"],
  kind: CanvasNode["kind"]
): CanvasNode {
  return {
    id,
    hatId,
    round,
    kind,
    title: id,
    summary: id,
    content: id,
    sourceNodeIds: [],
    tags: ["test"],
    position: { x: 0, y: 0 }
  };
}
