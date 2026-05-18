import { useBrainstormStore } from "../store/useBrainstormStore";

it("runs a brainstorm session and stores the selected node id", () => {
  const store = useBrainstormStore.getState();
  store.runWorkflow("优化设计交付阶段的方案讨论");
  const firstNodeId = useBrainstormStore.getState().session?.nodes[0]?.id;

  expect(firstNodeId).toBeTruthy();

  useBrainstormStore.getState().selectNode(firstNodeId!);
  expect(useBrainstormStore.getState().selectedNodeId).toBe(firstNodeId);
});
