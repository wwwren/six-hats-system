import { describe, expect, it } from "vitest";

import type { CanvasNode } from "../types.js";
import {
  chooseNextDecision,
  getAvailablePlanSteps
} from "../services/blueCoordinator.js";
import {
  createBootstrapPlan,
  resolveBootstrapDecision
} from "../services/decisionPolicy.js";

describe("blueCoordinator", () => {
  it("selects the next ready step from pending agenda instead of relying on array order", () => {
    const pendingSteps = createBootstrapPlan();
    const createdNodes: CanvasNode[] = [
      createNode("r1-blue-1", "blue", 1, "task"),
      createNode("r1-white-2", "white", 1, "fact"),
      createNode("r1-red-3", "red", 1, "emotion"),
      createNode("r2-yellow-1", "yellow", 2, "opportunity"),
      createNode("r2-black-2", "black", 2, "risk"),
      createNode("r2-green-3", "green", 2, "idea"),
      createNode("r3-blue-1", "blue", 3, "summary")
    ];

    const remainingSteps = pendingSteps.filter(
      (step) =>
        ![
          "task-definition",
          "fact-finding",
          "emotion-insight",
          "value-opportunity",
          "risk-assessment",
          "idea-generation",
          "synthesis-summary"
        ].includes(step.objective)
    );

    const candidates = getAvailablePlanSteps(remainingSteps, createdNodes);

    expect(candidates.map((step) => step.objective)).toEqual([
      "design-direction",
      "risk-prioritization",
      "value-prioritization"
    ]);

    const decision = chooseNextDecision({
      pendingSteps: remainingSteps,
      candidates,
      createdNodes
    });

    expect(decision).toMatchObject({
      nextHatId: "green",
      objective: "design-direction",
      dependsOnNodeIds: ["r3-blue-1", "r2-green-3", "r2-yellow-1"],
      reasonCodes: ["blue-summary-ready", "needs-actionable-direction", "assign-green"],
      candidateHatIds: ["green", "black", "yellow"],
      candidateObjectives: [
        "design-direction",
        "risk-prioritization",
        "value-prioritization"
      ],
      winningFactors: expect.arrayContaining(["highest-priority-ready-candidate"]),
      blockedCandidates: expect.arrayContaining([
        expect.objectContaining({
          objective: "prd-recommendation",
          missingSignals: expect.arrayContaining([
            "needs-black-round-3",
            "needs-yellow-round-3"
          ])
        })
      ]),
      missingSignals: expect.arrayContaining([
        "needs-black-round-3",
        "needs-yellow-round-3"
      ])
    });
    expect(decision.scores[0]).toMatchObject({
      hatId: "green",
      objective: "design-direction",
      explanation: expect.stringContaining("higher")
    });
    expect(decision.scores[0]!.total).toBeGreaterThan(decision.scores[1]!.total);
    expect(decision.reason).toContain("blue-summary-ready");
    expect(decision.reason).toContain("needs-actionable-direction");
    expect(decision.reason).toContain("green");
    expect(decision.explanation).toContain("Blue summary is ready");
    expect(decision.explanation).toContain("green");
  });

  it("unblocks the final PRD recommendation only after the three round-3 specialist steps complete", () => {
    const pendingSteps = createBootstrapPlan().filter(
      (step) => step.objective === "prd-recommendation"
    );
    const createdNodes: CanvasNode[] = [
      createNode("r3-blue-1", "blue", 3, "summary"),
      createNode("r3-green-2", "green", 3, "direction"),
      createNode("r3-black-3", "black", 3, "risk")
    ];

    expect(getAvailablePlanSteps(pendingSteps, createdNodes)).toEqual([]);

    const unlockedNodes = [
      ...createdNodes,
      createNode("r3-yellow-4", "yellow", 3, "opportunity")
    ];

    const candidates = getAvailablePlanSteps(pendingSteps, unlockedNodes);

    expect(candidates).toHaveLength(1);
    const decision = resolveBootstrapDecision(candidates[0]!, unlockedNodes);

    expect(decision).toMatchObject({
      objective: "prd-recommendation",
      dependsOnNodeIds: ["r3-blue-1", "r3-green-2", "r3-black-3", "r3-yellow-4"],
      reasonCodes: [
        "round-3-convergence-ready",
        "needs-prd-recommendation",
        "assign-blue"
      ],
      candidateHatIds: ["blue"],
      candidateObjectives: ["prd-recommendation"]
    });
    expect(decision.reason).toContain("round-3-convergence-ready");
    expect(decision.reason).toContain("prd-recommendation");
    expect(decision.explanation).toContain("round 3 specialists");
  });
});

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
