import { Router } from "express";

import { createBrainstormOrchestrator } from "../services/brainstormOrchestrator.js";
import { initSse, writeSseEvent } from "../services/streamWriter.js";
import type {
  BrainstormStreamEvent,
  CanvasNode,
  HatId,
  HatObjective,
  HatResponsePayload
} from "../types.js";

const HAT_KINDS: Record<HatId, HatResponsePayload["kind"]> = {
  blue: "summary",
  white: "task",
  red: "emotion",
  yellow: "opportunity",
  black: "risk",
  green: "idea"
};

interface CreateBrainstormRouterInput {
  model?: string;
  generateHatResponse?: (input: {
    brief: string;
    hatId: HatId;
    round: 1 | 2 | 3;
    objective: HatObjective;
    contextNodes: CanvasNode[];
  }) => Promise<HatResponsePayload>;
}

export function createBrainstormRouter(
  input: CreateBrainstormRouterInput = {}
) {
  const router = Router();
  const sessions = new Map<string, string>();
  const generateHatResponse =
    input.generateHatResponse ?? createPlaceholderHatResponse;
  const model = input.model ?? "placeholder-qwen";

  router.post("/sessions", (request, response) => {
    const { brief } = request.body ?? {};

    if (typeof brief !== "string" || brief.trim() === "") {
      response.status(400).json({ message: "brief is required" });
      return;
    }

    const sessionId = crypto.randomUUID();
    sessions.set(sessionId, brief);

    response.status(201).json({ sessionId });
  });

  router.get("/sessions/:sessionId/stream", async (request, response) => {
    const { sessionId } = request.params;
    const brief = sessions.get(sessionId);

    if (!brief) {
      response.status(404).json({ message: "session not found" });
      return;
    }

    initSse(response);

    const orchestrator = createBrainstormOrchestrator({
      model,
      generateHatResponse
    });

    try {
      for await (const event of orchestrator.run(brief)) {
        writeSseEvent(response, withSessionId(event, sessionId));
      }
    } finally {
      sessions.delete(sessionId);
      response.end();
    }
  });

  return router;
}

async function createPlaceholderHatResponse({
  brief,
  hatId,
  round,
  objective,
  contextNodes
}: {
  brief: string;
  hatId: HatId;
  round: 1 | 2 | 3;
  objective: HatObjective;
  contextNodes: CanvasNode[];
}): Promise<HatResponsePayload> {
  return {
    title: `${round}轮-${hatId}-${objective}`,
    summary: `${hatId} 帽围绕 ${objective} 的占位总结`,
    content:
      objective === "prd-recommendation"
        ? `# PRD：${brief}

## 背景与目标
- 占位响应

## 核心功能
- 占位响应

## 风险与待确认项
- 占位响应`
        : `占位响应：${brief}`,
    kind: objective === "prd-recommendation" ? "recommendation" : HAT_KINDS[hatId],
    sourceHints: contextNodes.at(-1) ? [contextNodes.at(-1)!.title] : [],
    tags: ["placeholder", hatId, objective]
  };
}

function withSessionId(
  event: BrainstormStreamEvent,
  sessionId: string
): BrainstormStreamEvent {
  return {
    ...event,
    sessionId
  };
}
