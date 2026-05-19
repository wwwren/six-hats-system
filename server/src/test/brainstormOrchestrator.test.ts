import { describe, expect, it } from "vitest";

import { createBrainstormOrchestrator } from "../services/brainstormOrchestrator.js";
import type { BrainstormStreamEvent } from "../types.js";

describe("createBrainstormOrchestrator", () => {
  it("runs the fixed 11-step plan and emits completed node metadata", async () => {
    const events: BrainstormStreamEvent[] = [];
    const orchestrator = createBrainstormOrchestrator({
      model: "qwen3.6-plus",
      generateHatResponse: async ({ hatId, round }) => ({
        title:
          round === 1 && hatId === "blue"
            ? "Task Overview"
            : `${hatId}-${round}`,
        summary: "summary",
        content: "content",
        kind: round === 1 ? "task" : "idea",
        sourceHints: round === 2 && hatId === "yellow" ? ["task"] : [],
        tags: ["test"]
      })
    });

    for await (const event of orchestrator.run("测试 brief")) {
      events.push(event);
    }

    expect(events[0]?.type).toBe("session.started");

    const roundStarted = events.filter(
      (event): event is Extract<BrainstormStreamEvent, { type: "round.started" }> =>
        event.type === "round.started"
    );
    expect(roundStarted).toHaveLength(11);
    expect(roundStarted.map((event) => `${event.round}-${event.hatId}`)).toEqual([
      "1-blue",
      "1-white",
      "1-red",
      "2-yellow",
      "2-black",
      "2-green",
      "3-blue",
      "3-green",
      "3-black",
      "3-yellow",
      "3-blue"
    ]);

    const nodes = events.filter(
      (event): event is Extract<BrainstormStreamEvent, { type: "node.created" }> =>
        event.type === "node.created"
    );
    const yellowNode = nodes.find((event) => event.node.id === "r2-yellow-1")?.node;

    expect(yellowNode).toMatchObject({
      id: "r2-yellow-1",
      hatId: "yellow",
      round: 2,
      sourceNodeIds: ["r1-blue-1"],
      position: {
        x: 460,
        y: 160
      }
    });

    const edges = events.filter(
      (event): event is Extract<BrainstormStreamEvent, { type: "edge.created" }> =>
        event.type === "edge.created"
    );
    expect(edges.length).toBeGreaterThan(0);
    expect(edges[0]?.edge).toMatchObject({
      source: "r1-blue-1",
      target: "r2-yellow-1"
    });

    expect(events.at(-1)?.type).toBe("session.completed");
  });
});
