import { parseStreamEvent } from "./stream";
import type { BrainstormStreamEvent } from "../types/brainstorm";

interface StartLiveWorkflowInput {
  brief: string;
  onEvent: (event: BrainstormStreamEvent) => void;
}

const DEFAULT_API_BASE_URL = "http://localhost:8787";

export async function startLiveWorkflow({
  brief,
  onEvent
}: StartLiveWorkflowInput): Promise<() => void> {
  const sessionId = await createBrainstormSession(brief);
  const streamUrl = `${getApiBaseUrl()}/api/brainstorm/sessions/${sessionId}/stream`;

  onEvent({
    type: "session.started",
    sessionId,
    brief
  });

  const eventSource = new EventSource(streamUrl);
  let isClosed = false;

  const close = () => {
    if (isClosed) {
      return;
    }

    isClosed = true;
    eventSource.close();
  };

  eventSource.onmessage = (messageEvent) => {
    try {
      const event = parseStreamEvent(messageEvent.data);
      onEvent(event);

      if (event.type === "session.completed" || event.type === "session.error") {
        close();
      }
    } catch (error) {
      onEvent({
        type: "session.error",
        sessionId,
        message:
          error instanceof Error ? error.message : "无法解析实时协作事件"
      });
      close();
    }
  };

  eventSource.onerror = () => {
    onEvent({
      type: "session.error",
      sessionId,
      message: "实时协作连接已中断"
    });
    close();
  };

  return close;
}

async function createBrainstormSession(brief: string): Promise<string> {
  const response = await fetch(`${getApiBaseUrl()}/api/brainstorm/sessions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ brief })
  });

  if (!response.ok) {
    throw new Error("无法创建实时协作会话");
  }

  const payload = (await response.json()) as { sessionId?: string };

  if (!payload.sessionId) {
    throw new Error("实时协作会话缺少 sessionId");
  }

  return payload.sessionId;
}

function getApiBaseUrl(): string {
  return (
    import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/$/, "") ??
    DEFAULT_API_BASE_URL
  );
}
