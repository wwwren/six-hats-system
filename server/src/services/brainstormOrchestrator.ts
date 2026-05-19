import type { CanvasEdge, CanvasNode, HatId } from "../types.js";
import type { BrainstormStreamEvent, HatResponsePayload } from "../types.js";
import { getNodePosition } from "../../../shared/brainstormLayout.js";

import { resolveSourceNodeIds } from "./sourceResolver.js";

interface GenerateHatResponseInput {
  brief: string;
  hatId: HatId;
  round: 1 | 2 | 3;
  contextNodes: CanvasNode[];
}

interface BrainstormOrchestratorDeps {
  model: string;
  generateHatResponse: (
    input: GenerateHatResponseInput
  ) => Promise<HatResponsePayload>;
}

interface BrainstormOrchestrator {
  run: (brief: string) => AsyncGenerator<BrainstormStreamEvent>;
}

interface PlanStep {
  hatId: HatId;
  round: 1 | 2 | 3;
}

const PLAN_STEPS: PlanStep[] = [
  { round: 1, hatId: "blue" },
  { round: 1, hatId: "white" },
  { round: 1, hatId: "red" },
  { round: 2, hatId: "yellow" },
  { round: 2, hatId: "black" },
  { round: 2, hatId: "green" },
  { round: 3, hatId: "blue" },
  { round: 3, hatId: "green" },
  { round: 3, hatId: "black" },
  { round: 3, hatId: "yellow" },
  { round: 3, hatId: "blue" }
];

export function createBrainstormOrchestrator(
  deps: BrainstormOrchestratorDeps
): BrainstormOrchestrator {
  return {
    async *run(brief: string): AsyncGenerator<BrainstormStreamEvent> {
      const sessionId = `session-${crypto.randomUUID()}`;
      const createdNodes: CanvasNode[] = [];

      yield {
        type: "session.started",
        sessionId,
        brief
      };

      try {
        for (const [stepIndex, step] of PLAN_STEPS.entries()) {
          const roundIndex = PLAN_STEPS.slice(0, stepIndex + 1).filter(
            (planStep) => planStep.round === step.round
          ).length - 1;

          yield {
            type: "round.started",
            sessionId,
            round: step.round,
            hatId: step.hatId
          };

          const contextNodes = selectContextNodes(createdNodes, step.round);
          const response = await deps.generateHatResponse({
            brief,
            hatId: step.hatId,
            round: step.round,
            contextNodes
          });

          const sourceNodeIds = resolveSourceNodeIds(
            createdNodes.map(({ id, title }) => ({ id, title })),
            response.sourceHints
          );

          const node = buildCanvasNode({
            response,
            hatId: step.hatId,
            round: step.round,
            roundIndex,
            sourceNodeIds
          });

          createdNodes.push(node);

          yield {
            type: "node.created",
            sessionId,
            node
          };

          for (const edge of buildEdges(node, createdNodes)) {
            yield {
              type: "edge.created",
              sessionId,
              edge
            };
          }
        }

        yield {
          type: "session.completed",
          sessionId,
          completedAt: new Date().toISOString()
        };
      } catch (error) {
        yield {
          type: "session.error",
          sessionId,
          message: error instanceof Error ? error.message : "Unknown error"
        };
      }
    }
  };
}

function selectContextNodes(
  createdNodes: CanvasNode[],
  round: 1 | 2 | 3
): CanvasNode[] {
  return createdNodes.filter((node) => node.round < round);
}

function buildCanvasNode({
  response,
  hatId,
  round,
  roundIndex,
  sourceNodeIds
}: {
  response: HatResponsePayload;
  hatId: HatId;
  round: 1 | 2 | 3;
  roundIndex: number;
  sourceNodeIds: string[];
}): CanvasNode {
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
    position: getNodePosition(hatId, round, roundIndex)
  };
}

function buildEdges(
  node: CanvasNode,
  createdNodes: CanvasNode[]
): CanvasEdge[] {
  return node.sourceNodeIds.flatMap((sourceNodeId, index) => {
    const sourceNode = createdNodes.find((candidate) => candidate.id === sourceNodeId);

    if (!sourceNode) {
      return [];
    }

    return [
      {
        id: `${sourceNodeId}->${node.id}-${index + 1}`,
        source: sourceNodeId,
        target: node.id,
        relation: determineRelation(node.hatId),
        label: `${sourceNode.title} -> ${node.title}`
      }
    ];
  });
}

function determineRelation(hatId: HatId): CanvasEdge["relation"] {
  switch (hatId) {
    case "blue":
      return "summarizes";
    case "black":
      return "challenges";
    case "yellow":
      return "highlights";
    case "green":
      return "transforms";
    case "red":
      return "supports";
    case "white":
    default:
      return "extends";
  }
}
