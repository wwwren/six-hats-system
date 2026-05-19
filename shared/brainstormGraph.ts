export type HatId = "blue" | "white" | "red" | "yellow" | "black" | "green";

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
