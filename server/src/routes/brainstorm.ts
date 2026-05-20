import { Router } from "express";

import { createBrainstormOrchestrator } from "../services/brainstormOrchestrator.js";
import { initSse, writeSseEvent } from "../services/streamWriter.js";
import type {
  BrainstormStreamEvent,
  HatId,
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

export function createBrainstormRouter() {
  const router = Router();
  const sessions = new Map<string, string>();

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
      model: "placeholder-qwen",
      generateHatResponse
    });

    for await (const event of orchestrator.run(brief)) {
      writeSseEvent(response, withSessionId(event, sessionId));
    }

    response.end();
  });

  return router;
}

async function generateHatResponse({
  brief,
  hatId,
  round,
  contextNodes
}: {
  brief: string;
  hatId: HatId;
  round: 1 | 2 | 3;
  contextNodes: Array<{ id: string; title: string }>;
}): Promise<HatResponsePayload> {
  return {
    title: `${round}轮-${hatId}帽`,
    summary: `${hatId} 帽对 brief 的占位总结`,
    content: `占位响应：${brief}`,
    kind: HAT_KINDS[hatId],
    sourceHints: contextNodes.at(-1) ? [contextNodes.at(-1)!.title] : [],
    tags: ["placeholder", hatId]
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
