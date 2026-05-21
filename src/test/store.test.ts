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
          workItemStatus: "proposed",
          taskId: "task-blue-1",
          createdFromDecisionObjective: "task-definition",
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
    expect(state.session?.nodes[0]).toMatchObject({
      workItemStatus: "proposed",
      taskId: "task-blue-1",
      createdFromDecisionObjective: "task-definition"
    });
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

  it("parses a raw orchestration.decision stream payload", () => {
    expect(
      parseStreamEvent(
        JSON.stringify({
          type: "orchestration.decision",
          sessionId: "session-decision",
          hatId: "blue",
          decision: {
            nextHatId: "blue",
            objective: "task-definition",
            reason: "bootstrap-start;blue-leads-problem-framing",
            reasonCodes: ["bootstrap-start", "blue-leads-problem-framing"],
            explanation: "Blue starts the session by framing the design problem.",
            dependsOnNodeIds: [],
            candidateHatIds: ["blue"],
            candidateObjectives: ["task-definition"],
            scores: [
              {
                hatId: "blue",
                objective: "task-definition",
                total: 0.82,
                breakdown: {
                  dependencyCompleteness: 0.6,
                  roundCoverage: 0.33,
                  objectivePriority: 1,
                  outputFreshness: 0.5,
                  hatDiversity: 1
                },
                winningFactors: ["highest-priority-ready-candidate"],
                explanation:
                  "task-definition scored higher because highest-priority-ready-candidate.",
                dependsOnNodeIds: []
              }
            ],
            winningFactors: ["highest-priority-ready-candidate"],
            blockedCandidates: [
              {
                hatId: "white",
                objective: "fact-finding",
                missingSignals: ["needs-blue-round-1"],
                explanation:
                  "fact-finding is blocked until needs-blue-round-1."
              }
            ],
            missingSignals: ["needs-blue-round-1"]
          }
        })
      )
    ).toEqual({
      type: "orchestration.decision",
      sessionId: "session-decision",
      hatId: "blue",
      decision: {
        nextHatId: "blue",
        objective: "task-definition",
        reason: "bootstrap-start;blue-leads-problem-framing",
        reasonCodes: ["bootstrap-start", "blue-leads-problem-framing"],
        explanation: "Blue starts the session by framing the design problem.",
        dependsOnNodeIds: [],
        candidateHatIds: ["blue"],
        candidateObjectives: ["task-definition"],
        scores: [
          {
            hatId: "blue",
            objective: "task-definition",
            total: 0.82,
            breakdown: {
              dependencyCompleteness: 0.6,
              roundCoverage: 0.33,
              objectivePriority: 1,
              outputFreshness: 0.5,
              hatDiversity: 1
            },
            winningFactors: ["highest-priority-ready-candidate"],
            explanation:
              "task-definition scored higher because highest-priority-ready-candidate.",
            dependsOnNodeIds: []
          }
        ],
        winningFactors: ["highest-priority-ready-candidate"],
        blockedCandidates: [
          {
            hatId: "white",
            objective: "fact-finding",
            missingSignals: ["needs-blue-round-1"],
            explanation:
              "fact-finding is blocked until needs-blue-round-1."
          }
        ],
        missingSignals: ["needs-blue-round-1"]
      }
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

  it("stores the latest orchestration decision for timeline explanations", () => {
    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "session.started",
        sessionId: "session-5",
        brief: "第五个 brief"
      });
    });

    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "orchestration.decision",
        sessionId: "session-5",
        hatId: "green",
        decision: {
          nextHatId: "green",
          objective: "design-direction",
          reason:
            "blue-summary-ready;needs-actionable-direction;assign-green;deps-r3-blue-1,r2-green-3,r2-yellow-1",
          reasonCodes: [
            "blue-summary-ready",
            "needs-actionable-direction",
            "assign-green"
          ],
          explanation:
            "Blue summary is ready, so green should turn it into an actionable direction.",
          dependsOnNodeIds: ["r3-blue-1", "r2-green-3", "r2-yellow-1"],
          candidateHatIds: ["green", "black", "yellow"],
          candidateObjectives: [
            "design-direction",
            "risk-prioritization",
            "value-prioritization"
          ],
          scores: [
            {
              hatId: "green",
              objective: "design-direction",
              total: 0.72,
              breakdown: {
                dependencyCompleteness: 1,
                roundCoverage: 1,
                objectivePriority: 0.3,
                outputFreshness: 0.66,
                hatDiversity: 1
              },
              winningFactors: [
                "highest-priority-ready-candidate",
                "fresh-dependency-context"
              ],
              explanation:
                "design-direction scored higher because highest-priority-ready-candidate, fresh-dependency-context.",
              dependsOnNodeIds: ["r3-blue-1", "r2-green-3", "r2-yellow-1"]
            }
          ],
          winningFactors: [
            "highest-priority-ready-candidate",
            "fresh-dependency-context"
          ],
          blockedCandidates: [
            {
              hatId: "blue",
              objective: "prd-recommendation",
              missingSignals: [
                "needs-green-round-3",
                "needs-black-round-3",
                "needs-yellow-round-3"
              ],
              explanation:
                "prd-recommendation is blocked until needs-green-round-3, needs-black-round-3, needs-yellow-round-3."
            }
          ],
          missingSignals: [
            "needs-green-round-3",
            "needs-black-round-3",
            "needs-yellow-round-3"
          ]
        }
      });
    });

    const state = useBrainstormStore.getState();
    expect(state.currentDecision).toMatchObject({
      nextHatId: "green",
      objective: "design-direction",
      reasonCodes: [
        "blue-summary-ready",
        "needs-actionable-direction",
        "assign-green"
      ],
      candidateHatIds: ["green", "black", "yellow"],
      winningFactors: [
        "highest-priority-ready-candidate",
        "fresh-dependency-context"
      ]
    });
    expect(state.currentDecision?.blockedCandidates[0]?.objective).toBe(
      "prd-recommendation"
    );
    expect(state.decisionHistory).toHaveLength(1);
  });

  it("stores live agent task and state updates", () => {
    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "session.started",
        sessionId: "session-6",
        brief: "第六个 brief"
      });
    });

    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "agent.task.started",
        sessionId: "session-6",
        hatId: "green",
        task: {
          id: "task-green-1",
          assignedTo: "green",
          objective: "design-direction",
          promptContextNodeIds: ["r3-blue-1", "r2-green-3", "r2-yellow-1"],
          requestedBy: "blue",
          createdAt: "2026-05-20T07:00:00.000Z"
        }
      });
    });

    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "agent.state.updated",
        sessionId: "session-6",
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
            promptContextNodeIds: ["r3-blue-1", "r2-green-3", "r2-yellow-1"],
            requestedBy: "blue",
            createdAt: "2026-05-20T07:00:00.000Z"
          },
          lastOutputNodeIds: []
        }
      });
    });

    const state = useBrainstormStore.getState();
    expect(state.agentTasks.green?.objective).toBe("design-direction");
    expect(state.agentStates.green?.status).toBe("running");
  });

  it("tracks parallel group lifecycle and arbitration metadata", () => {
    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "session.started",
        sessionId: "session-parallel",
        brief: "并行 brief"
      });
    });

    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "parallel.group.started",
        sessionId: "session-parallel",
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
        type: "arbitration.completed",
        sessionId: "session-parallel",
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

    const state = useBrainstormStore.getState();
    expect(state.parallelGroups[0]).toMatchObject({
      id: "group-a",
      status: "running"
    });
    expect(state.latestArbitration).toMatchObject({
      groupId: "group-a",
      nextObjective: "value-opportunity"
    });
  });

  it("appends runtime activity entries in event order", () => {
    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "session.started",
        sessionId: "session-7",
        brief: "第七个 brief"
      });
    });

    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "orchestration.decision",
        sessionId: "session-7",
        hatId: "green",
        decision: {
          nextHatId: "green",
          objective: "design-direction",
          reason: "blue-summary-ready;needs-actionable-direction;assign-green",
          reasonCodes: [
            "blue-summary-ready",
            "needs-actionable-direction",
            "assign-green"
          ],
          explanation:
            "Blue summary is ready, so green should turn it into an actionable direction.",
          dependsOnNodeIds: ["r3-blue-1"],
          candidateHatIds: ["green", "black"],
          candidateObjectives: ["design-direction", "risk-prioritization"]
        }
      });
    });

    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "agent.task.started",
        sessionId: "session-7",
        hatId: "green",
        task: {
          id: "task-green-2",
          assignedTo: "green",
          objective: "design-direction",
          promptContextNodeIds: ["r3-blue-1"],
          requestedBy: "blue",
          createdAt: "2026-05-20T08:00:00.000Z"
        }
      });
    });

    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "agent.state.updated",
        sessionId: "session-7",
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
            id: "task-green-2",
            assignedTo: "green",
            objective: "design-direction",
            promptContextNodeIds: ["r3-blue-1"],
            requestedBy: "blue",
            createdAt: "2026-05-20T08:00:00.000Z"
          },
          lastOutputNodeIds: []
        }
      });
    });

    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "node.created",
        sessionId: "session-7",
        node: {
          id: "r3-green-2",
          hatId: "green",
          round: 3,
          kind: "direction",
          title: "设计方向",
          summary: "summary",
          content: "content",
          sourceNodeIds: ["r3-blue-1"],
          tags: ["direction"],
          position: { x: 0, y: 0 }
        }
      });
    });

    const state = useBrainstormStore.getState();
    expect(state.activityLog.map((entry) => entry.kind)).toEqual([
      "decision",
      "task",
      "state",
      "node"
    ]);
    expect(state.activityLog.at(-1)).toMatchObject({
      hatId: "green",
      title: "设计方向",
      detail: "direction"
    });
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

  it("updates a node position after the user drags a card", () => {
    useBrainstormStore.getState().runWorkflow("拖拽节点测试");

    const firstNodeId = useBrainstormStore.getState().session?.nodes[0]?.id;
    expect(firstNodeId).toBeTruthy();

    useBrainstormStore.getState().updateNodePosition(firstNodeId!, {
      x: 1440,
      y: 320
    });

    expect(
      useBrainstormStore
        .getState()
        .session?.nodes.find((node) => node.id === firstNodeId)?.position
    ).toEqual({
      x: 1440,
      y: 320
    });
  });
});
