// Keep the server-side graph contracts aligned with the frontend shapes
// without pulling frontend source files into the server TypeScript program.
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

export interface HatResponsePayload {
  title: string;
  summary: string;
  content: string;
  kind: NodeKind;
  sourceHints: string[];
  tags: string[];
  priority?: "high" | "medium" | "low";
}

export type BrainstormStreamEvent =
  | { type: "session.started"; sessionId: string; brief: string }
  | { type: "round.started"; sessionId: string; round: 1 | 2 | 3; hatId: HatId }
  | { type: "node.created"; sessionId: string; node: CanvasNode }
  | { type: "edge.created"; sessionId: string; edge: CanvasEdge }
  | { type: "session.completed"; sessionId: string; completedAt: string }
  | { type: "session.error"; sessionId: string; message: string };
