import type {
  BlockedCandidate,
  CandidateScore,
  CandidateScoreBreakdown,
  CanvasNode,
  HatId,
  OrchestrationDecision
} from "../types.js";
import type { PlanStep } from "./decisionPolicy.js";
import { resolveBootstrapDecision } from "./decisionPolicy.js";

const OBJECTIVE_PRIORITY: Record<PlanStep["objective"], number> = {
  "task-definition": 1,
  "fact-finding": 2,
  "emotion-insight": 3,
  "value-opportunity": 4,
  "risk-assessment": 5,
  "idea-generation": 6,
  "synthesis-summary": 7,
  "design-direction": 8,
  "risk-prioritization": 9,
  "value-prioritization": 10,
  "prd-recommendation": 11
};

export function getAvailablePlanSteps(
  pendingSteps: PlanStep[],
  createdNodes: CanvasNode[]
): PlanStep[] {
  return pendingSteps.filter((step) => evaluateStep(step, createdNodes).isReady);
}

export function chooseNextDecision(input: {
  pendingSteps: PlanStep[];
  candidates: PlanStep[];
  createdNodes: CanvasNode[];
}): OrchestrationDecision {
  const scoredCandidates = input.candidates
    .map((candidate) => scoreCandidate(candidate, input.createdNodes))
    .sort(
      (left, right) =>
        right.total - left.total ||
        OBJECTIVE_PRIORITY[left.objective] - OBJECTIVE_PRIORITY[right.objective]
    );
  const topCandidate = scoredCandidates[0];

  if (!topCandidate) {
    throw new Error("missing orchestration candidate");
  }

  const step = input.candidates.find(
    (candidate) =>
      candidate.hatId === topCandidate.hatId &&
      candidate.objective === topCandidate.objective
  );

  if (!step) {
    throw new Error("missing orchestration candidate");
  }

  const decision = resolveBootstrapDecision(step, input.createdNodes);
  const blockedCandidates = input.pendingSteps
    .filter(
      (candidate) =>
        !input.candidates.some(
          (ready) =>
            ready.hatId === candidate.hatId &&
            ready.objective === candidate.objective
        )
    )
    .map((candidate) => buildBlockedCandidate(candidate, input.createdNodes));
  const missingSignals = Array.from(
    new Set(blockedCandidates.flatMap((candidate) => candidate.missingSignals))
  );

  return {
    ...decision,
    candidateHatIds: scoredCandidates.map((candidate) => candidate.hatId),
    candidateObjectives: scoredCandidates.map((candidate) => candidate.objective),
    scores: scoredCandidates,
    winningFactors: topCandidate.winningFactors,
    blockedCandidates,
    missingSignals
  };
}

function evaluateStep(
  step: PlanStep,
  createdNodes: CanvasNode[]
): {
  dependsOnNodeIds: string[];
  isReady: boolean;
  missingSignals: string[];
} {
  const requiredSelectors = getRequiredSelectors(step);

  if (step.objective === "task-definition") {
    return {
      dependsOnNodeIds: [],
      isReady: createdNodes.length === 0,
      missingSignals: createdNodes.length === 0 ? [] : ["session-already-started"]
    };
  }

  const missingSignals = requiredSelectors
    .filter(([hatId, round]) => !hasNode(createdNodes, hatId, round))
    .map(([hatId, round]) => buildMissingSignal(hatId, round));

  return {
    dependsOnNodeIds: requiredSelectors
      .filter(([hatId, round]) => hasNode(createdNodes, hatId, round))
      .flatMap(([hatId, round]) => {
        const match = createdNodes.find(
          (node) => node.hatId === hatId && node.round === round
        );

        return match ? [match.id] : [];
      }),
    isReady: missingSignals.length === 0,
    missingSignals
  };
}

function getRequiredSelectors(
  step: PlanStep
): Array<[CanvasNode["hatId"], CanvasNode["round"]]> {
  switch (step.objective) {
    case "task-definition":
      return [];
    case "fact-finding":
    case "emotion-insight":
      return [["blue", 1]];
    case "value-opportunity":
    case "risk-assessment":
    case "idea-generation":
      return [
        ["blue", 1],
        ["white", 1],
        ["red", 1]
      ];
    case "synthesis-summary":
      return [
        ["yellow", 2],
        ["black", 2],
        ["green", 2]
      ];
    case "design-direction":
      return [
        ["blue", 3],
        ["green", 2],
        ["yellow", 2]
      ];
    case "risk-prioritization":
      return [
        ["blue", 3],
        ["black", 2]
      ];
    case "value-prioritization":
      return [
        ["blue", 3],
        ["yellow", 2]
      ];
    case "prd-recommendation":
      return [
        ["blue", 3],
        ["green", 3],
        ["black", 3],
        ["yellow", 3]
      ];
  }
}

function buildBlockedCandidate(
  step: PlanStep,
  createdNodes: CanvasNode[]
): BlockedCandidate {
  const evaluation = evaluateStep(step, createdNodes);

  return {
    hatId: step.hatId,
    objective: step.objective,
    missingSignals: evaluation.missingSignals,
    explanation: buildBlockedExplanation(step, evaluation.missingSignals)
  };
}

function hasNode(
  createdNodes: CanvasNode[],
  hatId: CanvasNode["hatId"],
  round: CanvasNode["round"]
): boolean {
  return createdNodes.some(
    (node) => node.hatId === hatId && node.round === round
  );
}

function buildMissingSignal(hatId: HatId, round: CanvasNode["round"]): string {
  return `needs-${hatId}-round-${round}`;
}

function buildBlockedExplanation(
  step: PlanStep,
  missingSignals: string[]
): string {
  if (missingSignals.length === 0) {
    return `${step.objective} is ready.`;
  }

  return `${step.objective} is blocked until ${missingSignals.join(", ")}.`;
}

function scoreCandidate(
  step: PlanStep,
  createdNodes: CanvasNode[]
): CandidateScore {
  const evaluation = evaluateStep(step, createdNodes);
  const breakdown = buildScoreBreakdown(step, createdNodes, evaluation.dependsOnNodeIds);
  const total = roundScore(
    breakdown.dependencyCompleteness * 0.18 +
      breakdown.roundCoverage * 0.12 +
      breakdown.objectivePriority * 0.36 +
      breakdown.outputFreshness * 0.18 +
      breakdown.hatDiversity * 0.16
  );
  const winningFactors = buildWinningFactors(breakdown);

  return {
    hatId: step.hatId,
    objective: step.objective,
    total,
    breakdown,
    winningFactors,
    explanation: `${step.objective} scored higher because ${winningFactors.join(", ")}.`,
    dependsOnNodeIds: evaluation.dependsOnNodeIds
  };
}

function buildScoreBreakdown(
  step: PlanStep,
  createdNodes: CanvasNode[],
  dependsOnNodeIds: string[]
): CandidateScoreBreakdown {
  const lastNode = createdNodes.at(-1);
  const maxPriority = Math.max(...Object.values(OBJECTIVE_PRIORITY));
  const freshness =
    dependsOnNodeIds.length === 0
      ? 0.5
      : average(
          dependsOnNodeIds.map((nodeId) => {
            const index = createdNodes.findIndex((node) => node.id === nodeId);
            return index === -1 || createdNodes.length <= 1
              ? 0
              : index / (createdNodes.length - 1);
          })
        );

  return {
    dependencyCompleteness: dependsOnNodeIds.length === 0 ? 0.6 : 1,
    roundCoverage: roundScore(step.round / 3),
    objectivePriority: roundScore(
      1 - (OBJECTIVE_PRIORITY[step.objective] - 1) / (maxPriority - 1)
    ),
    outputFreshness: roundScore(freshness),
    hatDiversity: lastNode && lastNode.hatId === step.hatId ? 0.3 : 1
  };
}

function buildWinningFactors(
  breakdown: CandidateScoreBreakdown
): string[] {
  const factors: string[] = [];

  if (breakdown.objectivePriority >= 0.3) {
    factors.push("highest-priority-ready-candidate");
  }
  if (breakdown.outputFreshness >= 0.65) {
    factors.push("fresh-dependency-context");
  }
  if (breakdown.hatDiversity >= 0.9) {
    factors.push("hat-diversity");
  }
  if (breakdown.dependencyCompleteness >= 1) {
    factors.push("complete-dependency-coverage");
  }

  return factors.length > 0 ? factors : ["balanced-readiness"];
}

function average(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function roundScore(value: number): number {
  return Number(value.toFixed(3));
}
