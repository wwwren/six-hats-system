import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, it } from "vitest";
import App from "../App";
import { useBrainstormStore } from "../store/useBrainstormStore";

beforeEach(() => {
  useBrainstormStore.getState().reset();
});

it("renders the six hats brainstorm workspace shell", () => {
  render(<App />);
  expect(screen.getByText(/六帽协作系统/i)).toBeInTheDocument();
  expect(screen.getByText(/Blue Hat/i)).toBeInTheDocument();
  expect(screen.getByText(/协作轮次/i)).toBeInTheDocument();
  expect(screen.getByText(/节点详情/i)).toBeInTheDocument();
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
