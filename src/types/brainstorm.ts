import type {
  CanvasEdge,
  CanvasNode,
  HatId,
  NodeKind
} from "../../shared/brainstormGraph.js";

export type {
  CanvasEdge,
  CanvasNode,
  EdgeRelation,
  HatId,
  NodeKind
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

export type BrainstormStreamEvent =
  | { type: "session.started"; sessionId: string; brief: string }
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
