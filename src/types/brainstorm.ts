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
