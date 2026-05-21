import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, it, vi } from "vitest";
import App from "../App";
import { useBrainstormStore } from "../store/useBrainstormStore";

beforeEach(() => {
  useBrainstormStore.getState().reset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

it("renders the six hats brainstorm workspace shell", () => {
  render(<App />);
  expect(screen.getByText(/六帽协作系统/i)).toBeInTheDocument();
  expect(screen.getAllByText(/Blue Hat/i).length).toBeGreaterThan(0);
  expect(screen.getByText(/协作进度/i)).toBeInTheDocument();
  expect(screen.getByText(/节点详情/i)).toBeInTheDocument();
  expect(screen.getByText(/六帽角色与 Agent 状态/i)).toBeInTheDocument();
});

it("shows generated node cards after running the workflow", async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.type(
    screen.getByLabelText(/design brief/i),
    "优化设计评审协作"
  );
  await user.click(screen.getByRole("button", { name: /run workflow/i }));

  expect(await screen.findByText(/任务定义/i)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /导出 PRD/i })).toBeEnabled();
  expect(
    screen.getAllByText(/All round 3 specialists are ready, so blue can merge them into the final PRD recommendation./i)
      .length
  ).toBeGreaterThan(0);
  expect(screen.getByText(/运行轨迹/i)).toBeInTheDocument();
  expect(screen.getAllByText(/设计方向/i).length).toBeGreaterThan(0);
  expect(screen.getByText(/候选评分/i)).toBeInTheDocument();
  expect(screen.getByText(/阻塞候选/i)).toBeInTheDocument();
  expect(screen.getByText(/依赖节点明细/i)).toBeInTheDocument();
  expect(screen.getByText(/阻塞路径/i)).toBeInTheDocument();
  expect(screen.getByText(/当前聚焦/i)).toBeInTheDocument();
  expect(screen.getByText(/待解锁输入/i)).toBeInTheDocument();
  expect(screen.getAllByText(/当前依赖/i).length).toBeGreaterThan(0);
  expect(screen.getByText(/prd-recommendation is blocked/i)).toBeInTheDocument();
  expect(screen.getAllByText(/needs-green-round-3/i).length).toBeGreaterThan(0);
  expect(screen.getByText(/Green Hat · Round 3/i)).toBeInTheDocument();
  expect(screen.getByText(/关系图例/i)).toBeInTheDocument();
  expect(screen.getByText(/已收敛/i)).toBeInTheDocument();
});

it("shows full node details when a node is selected", async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.type(
    screen.getByLabelText(/design brief/i),
    "重构企业后台的新手引导"
  );
  await user.click(screen.getByRole("button", { name: /run workflow/i }));
  await user.click(await screen.findByText(/任务定义/i));

  expect(await screen.findByText(/来源节点/i)).toBeInTheDocument();
  expect(screen.getByText(/所属轮次/i)).toBeInTheDocument();
  expect(screen.getByText(/工作项状态/i)).toBeInTheDocument();
  expect(screen.getByText(/创建目标/i)).toBeInTheDocument();
});

it("shows live mode controls and current workflow state", async () => {
  const user = userEvent.setup();
  render(<App />);

  expect(screen.getByRole("button", { name: /mock/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /live/i })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /live/i }));

  expect(screen.getByText(/实时模式/i)).toBeInTheDocument();
});

it("shows current round and active hat when streaming state updates", () => {
  render(<App />);

  act(() => {
    useBrainstormStore.getState().applyStreamEvent({
      type: "session.started",
      sessionId: "app-live-session",
      brief: "测试实时状态"
    });
  });

  act(() => {
    useBrainstormStore.getState().applyStreamEvent({
      type: "round.started",
      sessionId: "app-live-session",
      round: 2,
      hatId: "yellow"
    });
  });

  expect(screen.getByText(/进行中：Round 2/i)).toBeInTheDocument();
  expect(
    screen.getByText(/yellow hat · Yellow Hat · 价值发现者/i)
  ).toBeInTheDocument();
});

it("shows the current error in the top bar", () => {
  render(<App />);

  act(() => {
    useBrainstormStore.getState().applyStreamEvent({
      type: "session.started",
      sessionId: "app-live-error",
      brief: "测试错误状态"
    });
  });

  act(() => {
    useBrainstormStore.getState().applyStreamEvent({
      type: "session.error",
      sessionId: "app-live-error",
      message: "SSE 连接失败"
    });
  });

  expect(screen.getByText(/SSE 连接失败/i)).toBeInTheDocument();
});

it("shows live agent runtime states in the workspace", () => {
  render(<App />);

  act(() => {
    useBrainstormStore.getState().applyStreamEvent({
      type: "session.started",
      sessionId: "app-live-agent-state",
      brief: "测试 agent 状态"
    });
  });

  act(() => {
    useBrainstormStore.getState().applyStreamEvent({
      type: "parallel.group.started",
      sessionId: "app-live-agent-state",
      group: {
        id: "group-a",
        phase: "group-a",
        taskIds: ["task-white-1", "task-red-1"],
        status: "running",
        arbitrationHatId: "blue"
      }
    });
  });

  act(() => {
    useBrainstormStore.getState().applyStreamEvent({
      type: "agent.task.started",
      sessionId: "app-live-agent-state",
      hatId: "green",
      task: {
        id: "task-green-1",
        assignedTo: "green",
        objective: "design-direction",
        promptContextNodeIds: ["r3-blue-1"],
        requestedBy: "blue",
        createdAt: "2026-05-20T07:00:00.000Z",
        groupId: "group-a",
        status: "running",
        dependsOnTaskIds: []
      }
    });
  });

  act(() => {
    useBrainstormStore.getState().applyStreamEvent({
      type: "agent.state.updated",
      sessionId: "app-live-agent-state",
      hatId: "green",
      state: {
        id: "green",
        status: "running",
        memory: {
          observations: [],
          referencedNodeIds: [],
          constraints: []
        },
        lastTask: {
          id: "task-green-1",
          assignedTo: "green",
          objective: "design-direction",
          promptContextNodeIds: ["r3-blue-1"],
          requestedBy: "blue",
          createdAt: "2026-05-20T07:00:00.000Z",
          groupId: "group-a",
          status: "running",
          dependsOnTaskIds: []
        },
        lastOutputNodeIds: []
      }
    });
  });

  act(() => {
    useBrainstormStore.getState().applyStreamEvent({
      type: "arbitration.completed",
      sessionId: "app-live-agent-state",
      hatId: "blue",
      groupId: "group-a",
      result: {
        groupId: "group-a",
        selectedTaskIds: ["task-white-1", "task-red-1"],
        rejectedTaskIds: [],
        supportingNodeIds: ["r1-white-1", "r1-red-1"],
        unresolvedSignals: [],
        nextObjective: "value-opportunity",
        shouldAdvance: true
      }
    });
  });

  expect(screen.getAllByText(/green hat/i).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/design-direction/i).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/执行中/i).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/group-a/i).length).toBeGreaterThan(0);
  expect(screen.getByText(/当前并行组/i)).toBeInTheDocument();
  expect(screen.getByText(/最新仲裁/i)).toBeInTheDocument();
  expect(screen.getAllByTestId("agent-status-dot").length).toBeGreaterThan(0);
});

it("starts a live workflow session and consumes streamed events", async () => {
  const user = userEvent.setup();
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ sessionId: "live-session-1" })
  });
  const originalEventSource = globalThis.EventSource;
  const originalFetch = globalThis.fetch;
  let eventSourceInstance: MockEventSource | null = null;

  class MockEventSource {
    onmessage: ((event: MessageEvent<string>) => void) | null = null;
    onerror: (() => void) | null = null;

    constructor(public url: string) {
      eventSourceInstance = this;
    }

    close() {}
  }

  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("EventSource", MockEventSource);

  render(<App />);

  await user.click(screen.getByRole("button", { name: /live/i }));
  await user.click(screen.getByRole("button", { name: /run workflow/i }));

  await waitFor(() => {
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8787/api/brainstorm/sessions",
      expect.objectContaining({
        method: "POST"
      })
    );
  });

  expect(eventSourceInstance).not.toBeNull();
  expect((eventSourceInstance as unknown as MockEventSource).url).toBe(
    "http://localhost:8787/api/brainstorm/sessions/live-session-1/stream"
  );

  act(() => {
    (eventSourceInstance as unknown as MockEventSource).onmessage?.({
      data: JSON.stringify({
        type: "round.started",
        sessionId: "live-session-1",
        round: 1,
        hatId: "blue"
      })
    } as MessageEvent<string>);
  });

  expect(screen.getByText(/进行中：Round 1/i)).toBeInTheDocument();

  if (originalFetch) {
    vi.stubGlobal("fetch", originalFetch);
  }

  if (originalEventSource) {
    vi.stubGlobal("EventSource", originalEventSource);
  }
});
