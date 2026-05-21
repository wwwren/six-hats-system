import type {
  CanvasEdge,
  CanvasNode,
  EvidenceLevel,
  HatId,
  NodeKind,
  WorkItemStatus
} from "../../shared/brainstormGraph.js";

export type {
  CanvasEdge,
  CanvasNode,
  EdgeRelation,
  EvidenceLevel,
  HatId,
  NodeKind,
  WorkItemStatus
} from "../../shared/brainstormGraph.js";

export interface HatAgent {
  id: HatId;
  name: string;
  color: string;
  bgColor: string;
  borderColor: string;
  description: string;
}

export type WorkflowMode = "mock" | "live";

export interface ParallelTaskGroup {
  id: string;
  phase: "group-a" | "group-b" | "group-c";
  taskIds: string[];
  status: "queued" | "running" | "awaiting-arbitration" | "completed";
  arbitrationHatId: "blue";
}

export interface ArbitrationResult {
  groupId: string;
  selectedTaskIds: string[];
  rejectedTaskIds: string[];
  supportingNodeIds: string[];
  unresolvedSignals: string[];
  nextObjective: OrchestrationDecision["objective"];
  shouldAdvance: boolean;
}

export interface BrainstormSession {
  id: string;
  brief: string;
  status: "idle" | "running" | "complete";
  currentRound: 0 | 1 | 2 | 3;
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  createdAt: string;
  completedAt?: string;
}

export interface OrchestrationDecision {
  nextHatId: HatId;
  objective:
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
  decisionMode: "sequential" | "parallel" | "arbitration";
  reason: string;
  reasonCodes: string[];
  explanation: string;
  dependsOnNodeIds: string[];
  candidateHatIds: HatId[];
  candidateObjectives: OrchestrationDecision["objective"][];
  scores: CandidateScore[];
  winningFactors: string[];
  blockedCandidates: BlockedCandidate[];
  missingSignals: string[];
  parallelGroupId?: string;
  selectedTaskIds?: string[];
  rejectedTaskIds?: string[];
}

export interface CandidateScoreBreakdown {
  dependencyCompleteness: number;
  roundCoverage: number;
  objectivePriority: number;
  outputFreshness: number;
  hatDiversity: number;
}

export interface CandidateScore {
  hatId: HatId;
  objective: OrchestrationDecision["objective"];
  total: number;
  breakdown: CandidateScoreBreakdown;
  winningFactors: string[];
  explanation: string;
  dependsOnNodeIds: string[];
}

export interface BlockedCandidate {
  hatId: HatId;
  objective: OrchestrationDecision["objective"];
  missingSignals: string[];
  explanation: string;
}

export interface AgentTask {
  id: string;
  assignedTo: HatId;
  objective: OrchestrationDecision["objective"];
  promptContextNodeIds: string[];
  requestedBy?: HatId;
  createdAt: string;
  groupId?: string;
  status: "queued" | "running" | "done";
  dependsOnTaskIds: string[];
}

export interface AgentMemory {
  observations: string[];
  referencedNodeIds: string[];
  constraints: string[];
}

export interface AgentState {
  id: HatId;
  status: "idle" | "running" | "waiting" | "done";
  memory: AgentMemory;
  lastTask?: AgentTask;
  lastOutputNodeIds: string[];
}

export interface ActivityLogEntry {
  id: string;
  hatId: HatId;
  kind: "decision" | "task" | "state" | "node";
  title: string;
  detail: string;
  objective?: OrchestrationDecision["objective"];
  status?: AgentState["status"];
}

export type BrainstormStreamEvent =
  | { type: "session.started"; sessionId: string; brief: string }
  | {
      type: "orchestration.decision";
      sessionId: string;
      hatId: HatId;
      decision: OrchestrationDecision;
    }
  | {
      type: "agent.task.queued";
      sessionId: string;
      hatId: HatId;
      task: AgentTask;
    }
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
  | { type: "round.started"; sessionId: string; round: 1 | 2 | 3; hatId: HatId }
  | { type: "node.created"; sessionId: string; node: CanvasNode }
  | { type: "edge.created"; sessionId: string; edge: CanvasEdge }
  | { type: "session.completed"; sessionId: string; completedAt: string }
  | { type: "session.error"; sessionId: string; message: string };

export interface MockHatOutput {
  hatId: HatId;
  round: 1 | 2 | 3;
  kind: NodeKind;
  title: string;
  summary: string;
  content: string;
  sourceNodeIds: string[];
  tags: string[];
  priority?: "high" | "medium" | "low";
}
