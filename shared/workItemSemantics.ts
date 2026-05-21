import type { EdgeRelation, WorkItemStatus } from "./brainstormGraph.js";

export function getWorkItemStatusForObjective(
  objective: string
): WorkItemStatus {
  switch (objective) {
    case "fact-finding":
    case "emotion-insight":
    case "value-opportunity":
    case "synthesis-summary":
      return "supported";
    case "risk-assessment":
      return "challenged";
    case "risk-prioritization":
    case "value-prioritization":
      return "prioritized";
    case "prd-recommendation":
      return "resolved";
    default:
      return "proposed";
  }
}

export function getEdgeRelationForObjective(objective: string): EdgeRelation {
  switch (objective) {
    case "fact-finding":
      return "supports";
    case "emotion-insight":
      return "reframes";
    case "value-opportunity":
      return "highlights";
    case "risk-assessment":
      return "challenges";
    case "idea-generation":
      return "extends";
    case "synthesis-summary":
      return "summarizes";
    case "design-direction":
      return "reframes";
    case "risk-prioritization":
      return "blocks";
    case "value-prioritization":
      return "prioritizes";
    case "prd-recommendation":
      return "resolves";
    default:
      return "supports";
  }
}
