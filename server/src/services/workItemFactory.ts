import {
  getEdgeRelationForObjective,
  getWorkItemStatusForObjective
} from "../../../shared/workItemSemantics.js";
import type {
  CanvasEdge,
  CanvasNode,
  HatId,
  HatObjective,
  HatResponsePayload,
  OrchestrationDecision
} from "../types.js";
import { getNodePosition } from "../../../shared/brainstormLayout.js";

export function buildWorkItemNode(input: {
  response: HatResponsePayload;
  hatId: HatId;
  round: 1 | 2 | 3;
  roundIndex: number;
  sourceNodeIds: string[];
  objective: HatObjective;
  taskId: string;
}): CanvasNode {
  const {
    response,
    hatId,
    round,
    roundIndex,
    sourceNodeIds,
    objective,
    taskId
  } = input;

  return {
    id: `r${round}-${hatId}-${roundIndex + 1}`,
    hatId,
    round,
    kind: response.kind,
    title: response.title,
    summary: response.summary,
    content: response.content,
    sourceNodeIds,
    tags: response.tags,
    priority: response.priority,
    workItemStatus: getWorkItemStatusForObjective(objective),
    taskId,
    createdFromDecisionObjective: objective,
    position: getNodePosition(hatId, round, roundIndex)
  };
}

export function buildWorkItemEdges(input: {
  node: CanvasNode;
  createdNodes: CanvasNode[];
  objective: HatObjective;
  hatId: HatId;
  decision: OrchestrationDecision;
}): CanvasEdge[] {
  const relation = getEdgeRelationForObjective(input.objective);

  return input.node.sourceNodeIds.flatMap((sourceNodeId, index) => {
    const sourceNode = input.createdNodes.find(
      (candidate) => candidate.id === sourceNodeId
    );

    if (!sourceNode) {
      return [];
    }

    return [
      {
        id: `${sourceNodeId}->${input.node.id}-${index + 1}`,
        source: sourceNodeId,
        target: input.node.id,
        relation,
        label: `${sourceNode.title} -> ${input.node.title}`,
        createdByHatId: input.hatId,
        evidenceLevel:
          relation === "summarizes" || relation === "resolves"
            ? "derived"
            : "direct"
      }
    ];
  });
}
