import { describe, expect, it } from "vitest";

import {
  buildWorkItemEdges,
  buildWorkItemNode
} from "../services/workItemFactory.js";

describe("workItemFactory", () => {
  it("maps objectives to semantic node metadata", () => {
    const node = buildWorkItemNode({
      response: {
        title: "PRD Final",
        summary: "summary",
        content: "content",
        kind: "recommendation",
        sourceHints: [],
        tags: ["prd"]
      },
      hatId: "blue",
      round: 3,
      roundIndex: 4,
      sourceNodeIds: ["r3-green-2"],
      objective: "prd-recommendation",
      taskId: "task-blue-11"
    });

    expect(node).toMatchObject({
      kind: "recommendation",
      workItemStatus: "resolved",
      taskId: "task-blue-11",
      createdFromDecisionObjective: "prd-recommendation"
    });
  });

  it("maps objectives to semantic edge relations", () => {
    const node = buildWorkItemNode({
      response: {
        title: "Direction",
        summary: "summary",
        content: "content",
        kind: "direction",
        sourceHints: [],
        tags: ["ui"]
      },
      hatId: "green",
      round: 3,
      roundIndex: 1,
      sourceNodeIds: ["r3-blue-1"],
      objective: "design-direction",
      taskId: "task-green-8"
    });
    const edges = buildWorkItemEdges({
      node,
      createdNodes: [
        {
          id: "r3-blue-1",
          hatId: "blue",
          round: 3,
          kind: "summary",
          title: "Summary",
          summary: "summary",
          content: "content",
          sourceNodeIds: [],
          tags: [],
          position: { x: 0, y: 0 }
        }
      ],
      objective: "design-direction",
      hatId: "green",
      decision: {
        nextHatId: "green",
        objective: "design-direction",
        reason: "reason",
        reasonCodes: [],
        explanation: "explanation",
        dependsOnNodeIds: ["r3-blue-1"],
        candidateHatIds: ["green"],
        candidateObjectives: ["design-direction"],
        scores: [],
        winningFactors: [],
        blockedCandidates: [],
        missingSignals: []
      }
    });

    expect(edges[0]).toMatchObject({
      relation: "reframes",
      createdByHatId: "green",
      evidenceLevel: "direct"
    });
  });
});
