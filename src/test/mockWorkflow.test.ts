import { HAT_AGENTS } from "../data/hats";
import {
  buildMockActivityLog,
  buildMockDecisionHistory,
  runSixHatsWorkflow
} from "../lib/mockWorkflow";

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

it("places each round into a clean visual lane on the canvas", () => {
  const session = runSixHatsWorkflow("为 AI 设计助手设计首次上手体验");
  const round1 = session.nodes.filter((node) => node.round === 1);
  const round2 = session.nodes.filter((node) => node.round === 2);
  const round3 = session.nodes.filter((node) => node.round === 3);

  expect(Math.max(...round1.map((node) => node.position.x))).toBeLessThan(300);
  expect(Math.min(...round2.map((node) => node.position.x))).toBeGreaterThan(400);
  expect(Math.max(...round2.map((node) => node.position.x))).toBeLessThan(800);
  expect(Math.min(...round3.map((node) => node.position.x))).toBeGreaterThan(800);

  expect(new Set(round3.map((node) => `${node.position.x}-${node.position.y}`)).size).toBe(
    round3.length
  );
});

it("builds structured orchestration decisions for mock mode", () => {
  const session = runSixHatsWorkflow("为 AI 设计助手设计首次上手体验");
  const decisions = buildMockDecisionHistory(session);

  expect(decisions).toHaveLength(11);
  expect(decisions.at(-1)).toMatchObject({
    nextHatId: "blue",
    objective: "prd-recommendation",
    reasonCodes: ["round-3-convergence-ready", "needs-prd-recommendation", "assign-blue"],
    candidateHatIds: ["blue"]
  });
});

it("builds an activity log that shows the runtime progression in mock mode", () => {
  const session = runSixHatsWorkflow("为 AI 设计助手设计首次上手体验");
  const decisions = buildMockDecisionHistory(session);
  const activityLog = buildMockActivityLog(session, decisions);

  expect(activityLog[0]).toMatchObject({
    hatId: "blue",
    kind: "decision",
    objective: "task-definition"
  });
  expect(activityLog.some((entry) => entry.kind === "node")).toBe(true);
  expect(activityLog.at(-1)).toMatchObject({
    hatId: "blue",
    kind: "state",
    status: "done"
  });
});

it("builds semantic work items and collaboration edges in mock mode", () => {
  const session = runSixHatsWorkflow("为 AI 设计助手设计首次上手体验");
  const prioritizedNode = session.nodes.find(
    (node) => node.id === "r3-black-3"
  );
  const resolvedNode = session.nodes.find((node) => node.id === "r3-blue-5");
  const reframesEdge = session.edges.find((edge) => edge.target === "r3-green-2");
  const resolvesEdge = session.edges.find((edge) => edge.target === "r3-blue-5");

  expect(prioritizedNode).toMatchObject({
    workItemStatus: "prioritized",
    createdFromDecisionObjective: "risk-prioritization"
  });
  expect(resolvedNode).toMatchObject({
    workItemStatus: "resolved",
    createdFromDecisionObjective: "prd-recommendation"
  });
  expect(reframesEdge).toMatchObject({
    relation: "reframes"
  });
  expect(resolvesEdge).toMatchObject({
    relation: "resolves"
  });
});
