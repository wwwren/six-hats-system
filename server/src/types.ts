import type {
  CanvasEdge,
  CanvasNode,
  HatId,
  NodeKind
} from "../../shared/brainstormGraph.js";
import type { AgentState } from "./agents/agentState.js";
import type { AgentTask } from "./agents/agentTask.js";

export type {
  CanvasEdge,
  CanvasNode,
  EdgeRelation,
  HatId,
  NodeKind
} from "../../shared/brainstormGraph.js";

export interface HatResponsePayload {
  title: string;
  summary: string;
  content: string;
  kind: NodeKind;
  sourceHints: string[];
  tags: string[];
  priority?: "high" | "medium" | "low";
}

export type HatObjective =
  | "task-definition"
  | "fact-finding"
  | "emotion-insight"
  | "value-opportunity"
  | "risk-assessment"
  | "idea-generation"
  | "synthesis-summary"
  | "design-direction"
  | "risk-prioritization"
  | "value-prioritization"
  | "prd-recommendation";

export interface CandidateScoreBreakdown {
  dependencyCompleteness: number;
  roundCoverage: number;
  objectivePriority: number;
  outputFreshness: number;
  hatDiversity: number;
}

export interface CandidateScore {
  hatId: HatId;
  objective: HatObjective;
  total: number;
  breakdown: CandidateScoreBreakdown;
  winningFactors: string[];
  explanation: string;
  dependsOnNodeIds: string[];
}

export interface BlockedCandidate {
  hatId: HatId;
  objective: HatObjective;
  missingSignals: string[];
  explanation: string;
}

export type DecisionMode = "sequential" | "parallel" | "arbitration";

export interface ParallelTaskGroup {
  id: string;
  phase: "group-a" | "group-b" | "group-c";
  taskIds: string[];
  status: "queued" | "running" | "awaiting-arbitration" | "completed";
  arbitrationHatId: "blue";
}

export interface ArbitrationResult {
  groupId: ParallelTaskGroup["id"];
  selectedTaskIds: string[];
  rejectedTaskIds: string[];
  supportingNodeIds: string[];
  unresolvedSignals: string[];
  nextObjective: HatObjective;
  shouldAdvance: boolean;
}

export interface OrchestrationDecision {
  nextHatId: HatId;
  objective: HatObjective;
  decisionMode: DecisionMode;
  reason: string;
  reasonCodes: string[];
  explanation: string;
  dependsOnNodeIds: string[];
  candidateHatIds: HatId[];
  candidateObjectives: HatObjective[];
  scores: CandidateScore[];
  winningFactors: string[];
  blockedCandidates: BlockedCandidate[];
  missingSignals: string[];
  parallelGroupId?: string;
  selectedTaskIds?: string[];
  rejectedTaskIds?: string[];
}

export type BrainstormStreamEvent =
  | { type: "session.started"; sessionId: string; brief: string }
  | {
      type: "orchestration.decision";
      sessionId: string;
      hatId: HatId;
      decision: OrchestrationDecision;
    }
  | { type: "agent.task.queued"; sessionId: string; hatId: HatId; task: AgentTask }
  | { type: "round.started"; sessionId: string; round: 1 | 2 | 3; hatId: HatId }
  | {
      type: "agent.task.started";
      sessionId: string;
      hatId: HatId;
      task: AgentTask;
    }
  | {
      type: "agent.task.completed";
      sessionId: string;
      hatId: HatId;
      task: AgentTask;
    }
  | {
      type: "agent.state.updated";
      sessionId: string;
      hatId: HatId;
      state: AgentState;
    }
  | {
      type: "parallel.group.started";
      sessionId: string;
      group: ParallelTaskGroup;
    }
  | {
      type: "parallel.group.completed";
      sessionId: string;
      group: ParallelTaskGroup;
    }
  | {
      type: "arbitration.started";
      sessionId: string;
      hatId: "blue";
      groupId: string;
    }
  | {
      type: "arbitration.completed";
      sessionId: string;
      hatId: "blue";
      groupId: string;
      result: ArbitrationResult;
    }
  | { type: "node.created"; sessionId: string; node: CanvasNode }
  | { type: "edge.created"; sessionId: string; edge: CanvasEdge }
  | { type: "session.completed"; sessionId: string; completedAt: string }
  | { type: "session.error"; sessionId: string; message: string };
