import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";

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
