import { describe, expect, it } from "vitest";

import { createBrainstormOrchestrator } from "../services/brainstormOrchestrator.js";
import type { BrainstormStreamEvent } from "../types.js";

describe("createBrainstormOrchestrator", () => {
  it("runs the fixed 11-step plan, narrows context by runtime dependencies, and emits completed node metadata", async () => {
    const events: BrainstormStreamEvent[] = [];
    const calls: Array<{
      hatId: string;
      round: number;
      objective: string;
      contextNodeIds: string[];
    }> = [];
    const orchestrator = createBrainstormOrchestrator({
      model: "qwen3.6-plus",
      generateHatResponse: async ({ hatId, round, objective, contextNodes }) => {
        calls.push({
          hatId,
          round,
          objective,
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

        if (objective === "prd-recommendation") {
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
      objective: "value-opportunity",
      contextNodeIds: ["r1-blue-1", "r1-white-2", "r1-red-3"]
    });
    expect(calls.find((call) => call.round === 3 && call.hatId === "green")).toEqual({
      hatId: "green",
      round: 3,
      objective: "design-direction",
      contextNodeIds: [
        "r3-blue-1",
        "r2-green-3",
        "r2-yellow-1",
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
      createdFromDecisionObjective: "value-opportunity",
      workItemStatus: "supported",
      sourceNodeIds: ["r1-blue-1"],
      position: {
        x: 560,
        y: 70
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
      relation: "resolves"
    });
    expect(
      edges.find((event) => event.edge.target === "r3-green-2")?.edge
    ).toMatchObject({
      relation: "reframes",
      createdByHatId: "green"
    });

    const finalNode = nodes.find((event) => event.node.id === "r3-blue-5")?.node;
    expect(finalNode).toMatchObject({
      kind: "recommendation",
      workItemStatus: "resolved",
      createdFromDecisionObjective: "prd-recommendation"
    });

    expect(
      calls.find(
        (call) => call.round === 3 && call.hatId === "blue" && call.objective === "prd-recommendation"
      )
    ).toEqual({
      hatId: "blue",
      round: 3,
      objective: "prd-recommendation",
      contextNodeIds: ["r3-blue-1", "r3-green-2", "r3-black-3", "r3-yellow-4"]
    });

    expect(events.at(-1)?.type).toBe("session.completed");
  });

  it("emits orchestration decisions plus per-hat task and state updates", async () => {
    const events: BrainstormStreamEvent[] = [];
    const orchestrator = createBrainstormOrchestrator({
      model: "qwen3.6-plus",
      generateHatResponse: async ({ hatId, round }) => ({
        title: `${hatId}-${round}`,
        summary: `${hatId} summary ${round}`,
        content: "content",
        kind: round === 3 && hatId === "blue" ? "summary" : "task",
        sourceHints: [],
        tags: ["test"]
      })
    });

    for await (const event of orchestrator.run("测试 brief")) {
      events.push(event);
    }

    const decisions = events.filter(
      (event): event is Extract<BrainstormStreamEvent, { type: "orchestration.decision" }> =>
        event.type === "orchestration.decision"
    );
    const taskStarted = events.filter(
      (event): event is Extract<BrainstormStreamEvent, { type: "agent.task.started" }> =>
        event.type === "agent.task.started"
    );
    const stateUpdated = events.filter(
      (event): event is Extract<BrainstormStreamEvent, { type: "agent.state.updated" }> =>
        event.type === "agent.state.updated"
    );

    expect(decisions).toHaveLength(11);
    expect(decisions[0]).toMatchObject({
      hatId: "blue",
      decision: {
        nextHatId: "blue",
        objective: "task-definition",
        decisionMode: "sequential",
        reason: expect.any(String),
        reasonCodes: ["bootstrap-start", "blue-leads-problem-framing"],
        candidateHatIds: ["blue"],
        candidateObjectives: ["task-definition"],
        explanation: expect.any(String),
        scores: [],
        blockedCandidates: [],
        missingSignals: []
      }
    });

    expect(taskStarted[0]).toMatchObject({
      hatId: "blue",
      task: {
        assignedTo: "blue",
        objective: "task-definition",
        requestedBy: "blue",
        promptContextNodeIds: []
      }
    });

    expect(
      stateUpdated.find(
        (event) => event.hatId === "blue" && event.state.status === "running"
      )
    ).toMatchObject({
      hatId: "blue",
      state: {
        id: "blue",
        status: "running",
        lastOutputNodeIds: []
      }
    });

    expect(
      stateUpdated.find(
        (event) =>
          event.hatId === "yellow" &&
          event.state.status === "done" &&
          event.state.lastTask?.objective === "value-opportunity"
      )
    ).toMatchObject({
      hatId: "yellow",
      state: {
        id: "yellow",
        status: "done",
        lastOutputNodeIds: ["r2-yellow-1"],
        memory: {
          observations: ["yellow summary 2"],
          referencedNodeIds: ["r1-blue-1", "r1-white-2", "r1-red-3"]
        }
      }
    });
  });

  it("builds decision dependencies and narrows prompt context to those dependent nodes", async () => {
    const events: BrainstormStreamEvent[] = [];
    const calls: Array<{
      hatId: string;
      objective: string;
      contextNodeIds: string[];
    }> = [];
    const orchestrator = createBrainstormOrchestrator({
      model: "qwen3.6-plus",
      generateHatResponse: async ({ hatId, objective, contextNodes }) => {
        calls.push({
          hatId,
          objective,
          contextNodeIds: contextNodes.map((node) => node.id)
        });

        return {
          title: `${hatId}-${objective}`,
          summary: "summary",
          content: "content",
          kind:
            objective === "risk-assessment" || objective === "risk-prioritization"
              ? "risk"
              : objective === "value-opportunity" || objective === "value-prioritization"
                ? "opportunity"
                : objective === "design-direction"
                  ? "direction"
                  : objective === "prd-recommendation"
                    ? "recommendation"
                    : objective === "emotion-insight"
                      ? "emotion"
                      : objective === "fact-finding"
                        ? "fact"
                        : objective === "idea-generation"
                          ? "idea"
                          : objective === "synthesis-summary"
                            ? "summary"
                            : "task",
          sourceHints: [],
          tags: ["test"]
        };
      }
    });

    for await (const event of orchestrator.run("测试 brief")) {
      events.push(event);
    }

    const decisions = events.filter(
      (event): event is Extract<BrainstormStreamEvent, { type: "orchestration.decision" }> =>
        event.type === "orchestration.decision"
    );

    expect(
      decisions.find((event) => event.decision.objective === "value-opportunity")?.decision
        .dependsOnNodeIds
    ).toEqual(["r1-blue-1", "r1-white-2", "r1-red-3"]);

    expect(
      decisions.find((event) => event.decision.objective === "design-direction")?.decision
        .dependsOnNodeIds
    ).toEqual(["r3-blue-1", "r2-green-3", "r2-yellow-1"]);

    expect(
      decisions.find((event) => event.decision.objective === "prd-recommendation")?.decision
        .dependsOnNodeIds
    ).toEqual(["r3-blue-1", "r3-green-2", "r3-black-3", "r3-yellow-4"]);

    expect(calls.find((call) => call.objective === "value-opportunity")).toEqual({
      hatId: "yellow",
      objective: "value-opportunity",
      contextNodeIds: ["r1-blue-1", "r1-white-2", "r1-red-3"]
    });

    expect(calls.find((call) => call.objective === "design-direction")).toEqual({
      hatId: "green",
      objective: "design-direction",
      contextNodeIds: ["r3-blue-1", "r2-green-3", "r2-yellow-1"]
    });

    expect(calls.find((call) => call.objective === "prd-recommendation")).toEqual({
      hatId: "blue",
      objective: "prd-recommendation",
      contextNodeIds: ["r3-blue-1", "r3-green-2", "r3-black-3", "r3-yellow-4"]
    });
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

  it("runs fixed parallel groups, emits arbitration lifecycle, and only starts final blue after group-c arbitration", async () => {
    const events: BrainstormStreamEvent[] = [];
    const orchestrator = createBrainstormOrchestrator({
      model: "qwen3.6-plus",
      generateHatResponse: async ({ hatId, objective }) => ({
        title: `${hatId}-${objective}`,
        summary: `${hatId} ${objective}`,
        content: "content",
        kind:
          objective === "fact-finding"
            ? "fact"
            : objective === "emotion-insight"
              ? "emotion"
              : objective === "value-opportunity" || objective === "value-prioritization"
                ? "opportunity"
                : objective === "risk-assessment" || objective === "risk-prioritization"
                  ? "risk"
                  : objective === "idea-generation"
                    ? "idea"
                    : objective === "synthesis-summary"
                      ? "summary"
                      : objective === "design-direction"
                        ? "direction"
                        : objective === "prd-recommendation"
                          ? "recommendation"
                          : "task",
        sourceHints: [],
        tags: ["test"]
      })
    });

    for await (const event of orchestrator.run("并行测试")) {
      events.push(event);
    }

    const groupStarted = events.filter(
      (event): event is Extract<BrainstormStreamEvent, { type: "parallel.group.started" }> =>
        event.type === "parallel.group.started"
    );
    const arbitrationStarted = events.filter(
      (event): event is Extract<BrainstormStreamEvent, { type: "arbitration.started" }> =>
        event.type === "arbitration.started"
    );
    const arbitrationCompleted = events.filter(
      (event): event is Extract<BrainstormStreamEvent, { type: "arbitration.completed" }> =>
        event.type === "arbitration.completed"
    );
    const taskQueued = events.filter(
      (event): event is Extract<BrainstormStreamEvent, { type: "agent.task.queued" }> =>
        event.type === "agent.task.queued"
    );
    const taskCompleted = events.filter(
      (event): event is Extract<BrainstormStreamEvent, { type: "agent.task.completed" }> =>
        event.type === "agent.task.completed"
    );
    const taskStarted = events.filter(
      (event): event is Extract<BrainstormStreamEvent, { type: "agent.task.started" }> =>
        event.type === "agent.task.started"
    );

    expect(groupStarted.map((event) => event.group.phase)).toEqual([
      "group-a",
      "group-b",
      "group-c"
    ]);
    expect(
      taskQueued.filter((event) => event.task.groupId === "group-a").map((event) => event.hatId)
    ).toEqual(["white", "red"]);
    expect(
      taskStarted.filter((event) => event.task.groupId === "group-a").map((event) => event.hatId)
    ).toEqual(["white", "red"]);
    expect(
      taskCompleted.filter((event) => event.task.groupId === "group-a").map((event) => event.hatId)
    ).toEqual(["white", "red"]);

    expect(arbitrationStarted.map((event) => event.groupId)).toEqual([
      "group-a",
      "group-b",
      "group-c"
    ]);
    expect(arbitrationCompleted[0]).toMatchObject({
      groupId: "group-a",
      result: {
        selectedTaskIds: expect.any(Array),
        rejectedTaskIds: [],
        nextObjective: "value-opportunity"
      }
    });

    const groupCArbitrationIndex = events.findIndex(
      (event) =>
        event.type === "arbitration.completed" && event.groupId === "group-c"
    );
    const finalBlueStartIndex = events.findIndex(
      (event) =>
        event.type === "agent.task.started" &&
        event.hatId === "blue" &&
        event.task.objective === "prd-recommendation"
    );

    expect(groupCArbitrationIndex).toBeGreaterThan(-1);
    expect(finalBlueStartIndex).toBeGreaterThan(groupCArbitrationIndex);
  });
});
