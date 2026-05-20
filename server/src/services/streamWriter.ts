import type { Response } from "express";

import type { BrainstormStreamEvent } from "../types.js";

export function initSse(response: Response) {
  response.setHeader("Content-Type", "text/event-stream");
  response.setHeader("Cache-Control", "no-cache");
  response.setHeader("Connection", "keep-alive");
  response.flushHeaders();
}

export function writeSseEvent(
  response: Response,
  event: BrainstormStreamEvent
) {
  response.write(`data: ${JSON.stringify(event)}\n\n`);
}
