export type HatId = "blue" | "white" | "red" | "yellow" | "black" | "green";

export interface HatAgent {
  id: HatId;
  name: string;
  color: string;
  bgColor: string;
  borderColor: string;
  description: string;
}

export type NodeKind =
  | "task"
  | "fact"
  | "emotion"
  | "opportunity"
  | "risk"
  | "idea"
  | "direction"
  | "summary"
  | "recommendation";

export type EdgeRelation =
  | "supports"
  | "extends"
  | "challenges"
  | "summarizes"
  | "transforms"
  | "highlights";

export interface CanvasNode {
  id: string;
  hatId: HatId;
  round: 1 | 2 | 3;
  kind: NodeKind;
  title: string;
  summary: string;
  content: string;
  sourceNodeIds: string[];
  tags: string[];
  priority?: "high" | "medium" | "low";
  position: {
    x: number;
    y: number;
  };
}

export interface CanvasEdge {
  id: string;
  source: string;
  target: string;
  relation: EdgeRelation;
  label: string;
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
