import { describe, expect, it } from "vitest";

import { createBrainstormOrchestrator } from "../services/brainstormOrchestrator.js";
import type { BrainstormStreamEvent } from "../types.js";

describe("createBrainstormOrchestrator", () => {
  it("runs the fixed 11-step plan, accumulates all prior context, and emits completed node metadata", async () => {
    const events: BrainstormStreamEvent[] = [];
    const calls: Array<{
      hatId: string;
      round: number;
      contextNodeIds: string[];
    }> = [];
    const orchestrator = createBrainstormOrchestrator({
      model: "qwen3.6-plus",
      generateHatResponse: async ({ hatId, round, contextNodes }) => {
        calls.push({
          hatId,
          round,
          contextNodeIds: contextNodes.map((node) => node.id)
        });

        if (round === 1 && hatId === "blue") {
          return {
            title: "Task Overview",
            summary: "summary",
            content: "content",
            kind: "task",
            sourceHints: [],
            tags: ["test"]
          };
        }

        if (round === 2 && hatId === "yellow") {
          return {
            title: "Opportunity Window",
            summary: "summary",
            content: "content",
            kind: "opportunity",
            sourceHints: ["task"],
            tags: ["test"]
          };
        }

        if (round === 3 && hatId === "blue" && contextNodes.length >= 10) {
          return {
            title: "Final Recommendation",
            summary: "summary",
            content: "content",
            kind: "recommendation",
            sourceHints: ["green-3"],
            tags: ["test"]
          };
        }

        return {
          title: `${hatId}-${round}`,
          summary: "summary",
          content: "content",
          kind:
            round === 3 && hatId === "blue"
              ? "summary"
              : round === 1
                ? "task"
                : "idea",
          sourceHints: [],
          tags: ["test"]
        };
      }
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

    expect(calls.find((call) => call.round === 2 && call.hatId === "yellow")).toEqual({
      hatId: "yellow",
      round: 2,
      contextNodeIds: ["r1-blue-1", "r1-white-2", "r1-red-3"]
    });
    expect(calls.find((call) => call.round === 3 && call.hatId === "green")).toEqual({
      hatId: "green",
      round: 3,
      contextNodeIds: [
        "r1-blue-1",
        "r1-white-2",
        "r1-red-3",
        "r2-yellow-1",
        "r2-black-2",
        "r2-green-3",
        "r3-blue-1"
      ]
    });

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
    expect(
      edges.find((event) => event.edge.target === "r3-blue-5")?.edge
    ).toMatchObject({
      source: "r3-green-2",
      target: "r3-blue-5",
      relation: "transforms"
    });

    expect(events.at(-1)?.type).toBe("session.completed");
  });

  it("emits session.error when hat generation throws", async () => {
    const events: BrainstormStreamEvent[] = [];
    const orchestrator = createBrainstormOrchestrator({
      model: "qwen3.6-plus",
      generateHatResponse: async ({ hatId, round }) => {
        if (round === 2 && hatId === "yellow") {
          throw new Error("generation failed");
        }

        return {
          title: `${hatId}-${round}`,
          summary: "summary",
          content: "content",
          kind: "task",
          sourceHints: [],
          tags: ["test"]
        };
      }
    });

    for await (const event of orchestrator.run("测试 brief")) {
      events.push(event);
    }

    expect(events.at(-1)).toMatchObject({
      type: "session.error",
      message: "generation failed"
    });
  });
});
