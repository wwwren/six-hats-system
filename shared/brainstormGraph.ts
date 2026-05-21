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
  | "recommendation"
  | "open-question"
  | "decision"
  | "requirement"
  | "hypothesis";

export type EdgeRelation =
  | "supports"
  | "extends"
  | "challenges"
  | "summarizes"
  | "transforms"
  | "highlights"
  | "asks-for-evidence"
  | "reframes"
  | "blocks"
  | "prioritizes"
  | "resolves";

export type WorkItemStatus =
  | "proposed"
  | "challenged"
  | "supported"
  | "prioritized"
  | "resolved";

export type EvidenceLevel = "direct" | "derived";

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
  workItemStatus?: WorkItemStatus;
  taskId?: string;
  createdFromDecisionObjective?: string;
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
  createdByHatId?: HatId;
  evidenceLevel?: EvidenceLevel;
}
