import { HAT_AGENTS } from "../data/hats";
import { runSixHatsWorkflow } from "../lib/mockWorkflow";

it("defines all six hat agents", () => {
  expect(HAT_AGENTS).toHaveLength(6);
  expect(HAT_AGENTS.map((hat) => hat.id)).toEqual([
    "blue",
    "white",
    "red",
    "yellow",
    "black",
    "green"
  ]);
});

it("creates a complete brainstorm session with nodes across three rounds", () => {
  const session = runSixHatsWorkflow("为 AI 设计助手设计首次上手体验");
  expect(session.nodes.length).toBeGreaterThan(0);
  expect(new Set(session.nodes.map((node) => node.round))).toEqual(new Set([1, 2, 3]));
  expect(session.edges.length).toBeGreaterThan(0);
  expect(session.status).toBe("complete");
});
