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
