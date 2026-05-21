import type {
  CanvasNode,
  HatId,
  HatObjective,
  OrchestrationDecision
} from "../types.js";

export interface PlanStep {
  hatId: HatId;
  round: 1 | 2 | 3;
  objective: HatObjective;
}

const BOOTSTRAP_PLAN: PlanStep[] = [
  { round: 1, hatId: "blue", objective: "task-definition" },
  { round: 1, hatId: "white", objective: "fact-finding" },
  { round: 1, hatId: "red", objective: "emotion-insight" },
  { round: 2, hatId: "yellow", objective: "value-opportunity" },
  { round: 2, hatId: "black", objective: "risk-assessment" },
  { round: 2, hatId: "green", objective: "idea-generation" },
  { round: 3, hatId: "blue", objective: "synthesis-summary" },
  { round: 3, hatId: "green", objective: "design-direction" },
  { round: 3, hatId: "black", objective: "risk-prioritization" },
  { round: 3, hatId: "yellow", objective: "value-prioritization" },
  { round: 3, hatId: "blue", objective: "prd-recommendation" }
];

export function createBootstrapPlan(): PlanStep[] {
  return [...BOOTSTRAP_PLAN];
}

export function resolveBootstrapDecision(
  step: PlanStep,
  createdNodes: CanvasNode[]
): OrchestrationDecision {
  const dependsOnNodeIds = selectDependencyNodeIds(step.objective, createdNodes);
  const reasonCodes = buildReasonCodes(step);

  return {
    nextHatId: step.hatId,
    objective: step.objective,
    reason: buildDecisionReason(step, dependsOnNodeIds),
    reasonCodes,
    explanation: buildExplanation(step),
    dependsOnNodeIds,
    candidateHatIds: [step.hatId],
    candidateObjectives: [step.objective],
    scores: [],
    winningFactors: [],
    blockedCandidates: [],
    missingSignals: []
  };
}

function buildDecisionReason(
  step: PlanStep,
  dependsOnNodeIds: string[]
): string {
  switch (step.objective) {
    case "task-definition":
      return "bootstrap-start;blue-leads-problem-framing";
    case "fact-finding":
      return "blue-scope-ready;need-grounding-facts";
    case "emotion-insight":
      return "blue-scope-ready;need-emotion-signal";
    case "value-opportunity":
      return "round-1-foundation-ready;need-value-opportunity";
    case "risk-assessment":
      return "round-1-foundation-ready;need-risk-assessment";
    case "idea-generation":
      return "round-1-foundation-ready;need-idea-generation";
    case "synthesis-summary":
      return "round-2-analysis-ready;blue-needs-synthesis-summary";
    case "design-direction":
      return `blue-summary-ready;needs-actionable-direction;assign-${step.hatId};deps-${dependsOnNodeIds.join(",")}`;
    case "risk-prioritization":
      return `blue-summary-ready;needs-risk-prioritization;assign-${step.hatId};deps-${dependsOnNodeIds.join(",")}`;
    case "value-prioritization":
      return `blue-summary-ready;needs-value-prioritization;assign-${step.hatId};deps-${dependsOnNodeIds.join(",")}`;
    case "prd-recommendation":
      return `round-3-convergence-ready;${step.objective};assign-${step.hatId};deps-${dependsOnNodeIds.join(",")}`;
  }
}

function buildReasonCodes(step: PlanStep): string[] {
  switch (step.objective) {
    case "task-definition":
      return ["bootstrap-start", "blue-leads-problem-framing"];
    case "fact-finding":
      return ["blue-scope-ready", "need-grounding-facts", "assign-white"];
    case "emotion-insight":
      return ["blue-scope-ready", "need-emotion-signal", "assign-red"];
    case "value-opportunity":
      return ["round-1-foundation-ready", "need-value-opportunity", "assign-yellow"];
    case "risk-assessment":
      return ["round-1-foundation-ready", "need-risk-assessment", "assign-black"];
    case "idea-generation":
      return ["round-1-foundation-ready", "need-idea-generation", "assign-green"];
    case "synthesis-summary":
      return ["round-2-analysis-ready", "need-synthesis-summary", "assign-blue"];
    case "design-direction":
      return ["blue-summary-ready", "needs-actionable-direction", "assign-green"];
    case "risk-prioritization":
      return ["blue-summary-ready", "needs-risk-prioritization", "assign-black"];
    case "value-prioritization":
      return ["blue-summary-ready", "needs-value-prioritization", "assign-yellow"];
    case "prd-recommendation":
      return ["round-3-convergence-ready", "needs-prd-recommendation", "assign-blue"];
  }
}

function buildExplanation(step: PlanStep): string {
  switch (step.objective) {
    case "task-definition":
      return "Blue starts the session by framing the design problem.";
    case "fact-finding":
      return "Blue scope is ready, so white should ground the discussion with facts and constraints.";
    case "emotion-insight":
      return "Blue scope is ready, so red should surface user emotions and hidden concerns.";
    case "value-opportunity":
      return "Round 1 foundation is complete, so yellow can identify the value opportunity.";
    case "risk-assessment":
      return "Round 1 foundation is complete, so black can assess implementation and product risks.";
    case "idea-generation":
      return "Round 1 foundation is complete, so green can open up the solution space.";
    case "synthesis-summary":
      return "Round 2 specialist outputs are ready, so blue can synthesize them.";
    case "design-direction":
      return "Blue summary is ready, so green should turn it into an actionable direction.";
    case "risk-prioritization":
      return "Blue summary is ready, so black should prioritize the most important risks.";
    case "value-prioritization":
      return "Blue summary is ready, so yellow should prioritize the strongest value bets.";
    case "prd-recommendation":
      return "All round 3 specialists are ready, so blue can merge them into the final PRD recommendation.";
  }
}

function selectDependencyNodeIds(
  objective: HatObjective,
  createdNodes: CanvasNode[]
): string[] {
  switch (objective) {
    case "task-definition":
    case "fact-finding":
    case "emotion-insight":
      return [];
    case "value-opportunity":
    case "risk-assessment":
    case "idea-generation":
      return createdNodes.filter((node) => node.round === 1).map((node) => node.id);
    case "synthesis-summary":
      return createdNodes.filter((node) => node.round === 2).map((node) => node.id);
    case "design-direction":
      return pickIds(createdNodes, [
        ["blue", 3],
        ["green", 2],
        ["yellow", 2]
      ]);
    case "risk-prioritization":
      return pickIds(createdNodes, [
        ["blue", 3],
        ["black", 2]
      ]);
    case "value-prioritization":
      return pickIds(createdNodes, [
        ["blue", 3],
        ["yellow", 2]
      ]);
    case "prd-recommendation":
      return createdNodes.filter((node) => node.round === 3).map((node) => node.id);
  }
}

function pickIds(
  createdNodes: CanvasNode[],
  selectors: Array<[HatId, 1 | 2 | 3]>
): string[] {
  return selectors.flatMap(([hatId, round]) => {
    const match = createdNodes.find(
      (node) => node.hatId === hatId && node.round === round
    );

    return match ? [match.id] : [];
  });
}
