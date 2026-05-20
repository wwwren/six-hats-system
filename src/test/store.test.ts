import { act } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { parseStreamEvent } from "../lib/stream";
import { useBrainstormStore } from "../store/useBrainstormStore";

describe("useBrainstormStore", () => {
  beforeEach(() => {
    useBrainstormStore.getState().reset();
  });

  it("runs a brainstorm session and stores the selected node id", () => {
    const store = useBrainstormStore.getState();
    store.runWorkflow("优化设计交付阶段的方案讨论");
    const firstNodeId = useBrainstormStore.getState().session?.nodes[0]?.id;

    expect(firstNodeId).toBeTruthy();

    useBrainstormStore.getState().selectNode(firstNodeId!);
    expect(useBrainstormStore.getState().selectedNodeId).toBe(firstNodeId);
  });

  it("applies streaming node and completion events", () => {
    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "session.started",
        sessionId: "session-1",
        brief: "测试 brief"
      });
    });

    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "node.created",
        sessionId: "session-1",
        node: {
          id: "r1-blue-1",
          hatId: "blue",
          round: 1,
          kind: "task",
          title: "任务定义",
          summary: "summary",
          content: "content",
          sourceNodeIds: [],
          tags: [],
          position: { x: 0, y: 0 }
        }
      });
    });

    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "session.completed",
        sessionId: "session-1",
        completedAt: "2026-05-19T08:00:00.000Z"
      });
    });

    const state = useBrainstormStore.getState();
    expect(state.session?.nodes).toHaveLength(1);
    expect(state.session?.status).toBe("complete");
  });

  it("parses a raw session.started stream payload", () => {
    expect(
      parseStreamEvent(
        JSON.stringify({
          type: "session.started",
          sessionId: "session-raw",
          brief: "原始载荷"
        })
      )
    ).toEqual({
      type: "session.started",
      sessionId: "session-raw",
      brief: "原始载荷"
    });
  });

  it("updates round and active hat when a new round starts", () => {
    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "session.started",
        sessionId: "session-2",
        brief: "第二个 brief"
      });
    });

    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "round.started",
        sessionId: "session-2",
        round: 2,
        hatId: "yellow"
      });
    });

    const state = useBrainstormStore.getState();
    expect(state.session?.currentRound).toBe(2);
    expect(state.activeHatId).toBe("yellow");
  });

  it("appends streamed edges", () => {
    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "session.started",
        sessionId: "session-3",
        brief: "第三个 brief"
      });
    });

    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "edge.created",
        sessionId: "session-3",
        edge: {
          id: "edge-1",
          source: "node-1",
          target: "node-2",
          relation: "supports",
          label: "支持"
        }
      });
    });

    expect(useBrainstormStore.getState().session?.edges).toEqual([
      {
        id: "edge-1",
        source: "node-1",
        target: "node-2",
        relation: "supports",
        label: "支持"
      }
    ]);
  });

  it("keeps the session and records errors when streaming fails", () => {
    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "session.started",
        sessionId: "session-4",
        brief: "第四个 brief"
      });
    });

    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "round.started",
        sessionId: "session-4",
        round: 1,
        hatId: "blue"
      });
    });

    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "session.error",
        sessionId: "session-4",
        message: "模型暂时不可用"
      });
    });

    const state = useBrainstormStore.getState();
    expect(state.session?.id).toBe("session-4");
    expect(state.session?.status).toBe("running");
    expect(state.error).toBe("模型暂时不可用");
    expect(state.activeHatId).toBeNull();
  });
});
