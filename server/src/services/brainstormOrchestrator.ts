import type {
  AgentTask,
  ArbitrationResult,
  BrainstormStreamEvent,
  CanvasNode,
  HatId,
  HatObjective,
  HatResponsePayload,
  OrchestrationDecision
} from "../types.js";

import { createAgentTask } from "../agents/agentTask.js";
import { resolveSourceNodeIds } from "./sourceResolver.js";
import { resolveBootstrapDecision, type PlanStep } from "./decisionPolicy.js";
import {
  completeAgentTask,
  createSessionRuntime,
  markParallelGroupCompleted,
  queueAgentTask,
  registerParallelGroup,
  startQueuedTask
} from "./sessionRuntime.js";
import { buildWorkItemEdges, buildWorkItemNode } from "./workItemFactory.js";
import { arbitrateParallelGroup } from "./arbiter.js";

interface GenerateHatResponseInput {
  brief: string;
  hatId: HatId;
  round: 1 | 2 | 3;
  objective: HatObjective;
  contextNodes: CanvasNode[];
}

interface BrainstormOrchestratorDeps {
  model: string;
  generateHatResponse: (
    input: GenerateHatResponseInput
  ) => Promise<HatResponsePayload>;
}

interface BrainstormOrchestrator {
  run: (brief: string) => AsyncGenerator<BrainstormStreamEvent>;
}

export function createBrainstormOrchestrator(
  deps: BrainstormOrchestratorDeps
): BrainstormOrchestrator {
  return {
    async *run(brief: string): AsyncGenerator<BrainstormStreamEvent> {
      const sessionId = `session-${crypto.randomUUID()}`;
      const runtime = createSessionRuntime();

      yield {
        type: "session.started",
        sessionId,
        brief
      };

      try {
        yield* runSequentialStep({
          sessionId,
          brief,
          runtime,
          step: { round: 1, hatId: "blue", objective: "task-definition" },
          deps
        });
        yield* runParallelGroup({
          sessionId,
          brief,
          runtime,
          groupId: "group-a",
          steps: [
            { round: 1, hatId: "white", objective: "fact-finding" },
            { round: 1, hatId: "red", objective: "emotion-insight" }
          ],
          deps
        });
        yield* runParallelGroup({
          sessionId,
          brief,
          runtime,
          groupId: "group-b",
          steps: [
            { round: 2, hatId: "yellow", objective: "value-opportunity" },
            { round: 2, hatId: "black", objective: "risk-assessment" },
            { round: 2, hatId: "green", objective: "idea-generation" }
          ],
          deps
        });
        yield* runSequentialStep({
          sessionId,
          brief,
          runtime,
          step: { round: 3, hatId: "blue", objective: "synthesis-summary" },
          deps
        });
        yield* runParallelGroup({
          sessionId,
          brief,
          runtime,
          groupId: "group-c",
          steps: [
            { round: 3, hatId: "green", objective: "design-direction" },
            { round: 3, hatId: "black", objective: "risk-prioritization" },
            { round: 3, hatId: "yellow", objective: "value-prioritization" }
          ],
          deps
        });
        yield* runSequentialStep({
          sessionId,
          brief,
          runtime,
          step: { round: 3, hatId: "blue", objective: "prd-recommendation" },
          deps
        });

        yield {
          type: "session.completed",
          sessionId,
          completedAt: new Date().toISOString()
        };
      } catch (error) {
        yield {
          type: "session.error",
          sessionId,
          message: error instanceof Error ? error.message : "Unknown error"
        };
      }
    }
  };
}

async function* runSequentialStep(input: {
  sessionId: string;
  brief: string;
  runtime: ReturnType<typeof createSessionRuntime>;
  step: PlanStep;
  deps: BrainstormOrchestratorDeps;
}): AsyncGenerator<BrainstormStreamEvent> {
  const decision = withDecisionMode(
    resolveBootstrapDecision(input.step, input.runtime.createdNodes),
    "sequential"
  );
  const roundIndex = input.runtime.createdNodes.filter(
    (node) => node.round === input.step.round
  ).length;

  yield {
    type: "orchestration.decision",
    sessionId: input.sessionId,
    hatId: decision.nextHatId,
    decision
  };
  yield {
    type: "round.started",
    sessionId: input.sessionId,
    round: input.step.round,
    hatId: decision.nextHatId
  };

  const contextNodes = selectContextNodes(
    input.runtime.createdNodes,
    decision.dependsOnNodeIds
  );
  const task = createAgentTask({
    assignedTo: decision.nextHatId,
    objective: decision.objective,
    promptContextNodeIds: contextNodes.map((node) => node.id),
    requestedBy: "blue",
    groupId: decision.parallelGroupId,
    dependsOnTaskIds: []
  });
  queueAgentTask(input.runtime, task);
  yield {
    type: "agent.task.queued",
    sessionId: input.sessionId,
    hatId: decision.nextHatId,
    task
  };

  const runningState = startQueuedTask(input.runtime, task);
  yield {
    type: "agent.task.started",
    sessionId: input.sessionId,
    hatId: decision.nextHatId,
    task: {
      ...task,
      status: "running"
    }
  };
  yield {
    type: "agent.state.updated",
    sessionId: input.sessionId,
    hatId: decision.nextHatId,
    state: runningState
  };

  const response = await input.deps.generateHatResponse({
    brief: input.brief,
    hatId: decision.nextHatId,
    round: input.step.round,
    objective: decision.objective,
    contextNodes
  });
  const node = buildNodeFromResponse({
    response,
    decision,
    runtime: input.runtime,
    round: input.step.round,
    roundIndex,
    task
  });
  const doneState = completeAgentTask(
    input.runtime,
    decision.nextHatId,
    {
      ...task,
      status: "done"
    },
    node
  );

  yield {
    type: "agent.task.completed",
    sessionId: input.sessionId,
    hatId: decision.nextHatId,
    task: {
      ...task,
      status: "done"
    }
  };
  yield { type: "node.created", sessionId: input.sessionId, node };
  yield {
    type: "agent.state.updated",
    sessionId: input.sessionId,
    hatId: decision.nextHatId,
    state: doneState
  };
  for (const edge of buildWorkItemEdges({
    node,
    createdNodes: input.runtime.createdNodes,
    objective: decision.objective,
    hatId: decision.nextHatId,
    decision
  })) {
    yield { type: "edge.created", sessionId: input.sessionId, edge };
  }
}

async function* runParallelGroup(input: {
  sessionId: string;
  brief: string;
  runtime: ReturnType<typeof createSessionRuntime>;
  groupId: "group-a" | "group-b" | "group-c";
  steps: PlanStep[];
  deps: BrainstormOrchestratorDeps;
}): AsyncGenerator<BrainstormStreamEvent> {
  const stepDecisions = input.steps.map((step) =>
    withDecisionMode(
      resolveBootstrapDecision(step, input.runtime.createdNodes),
      "parallel",
      input.groupId
    )
  );
  const taskIds = stepDecisions.map(() => crypto.randomUUID());
  const group = registerParallelGroup(input.runtime, input.groupId, taskIds);

  yield {
    type: "parallel.group.started",
    sessionId: input.sessionId,
    group
  };

  const roundIndexBase = input.runtime.createdNodes.filter(
    (node) => node.round === input.steps[0]?.round
  ).length;
  const running = stepDecisions.map((decision, index) => {
    const step = input.steps[index]!;
    const contextNodes = selectContextNodes(
      input.runtime.createdNodes,
      decision.dependsOnNodeIds
    );
    const task: AgentTask = {
      ...createAgentTask({
        assignedTo: decision.nextHatId,
        objective: decision.objective,
        promptContextNodeIds: contextNodes.map((node) => node.id),
        requestedBy: "blue",
        groupId: input.groupId,
        dependsOnTaskIds: []
      }),
      id: taskIds[index]!
    };

    return {
      step,
      decision,
      contextNodes,
      task,
      roundIndex: roundIndexBase + index
    };
  });

  for (const item of running) {
    queueAgentTask(input.runtime, item.task);
    yield {
      type: "orchestration.decision",
      sessionId: input.sessionId,
      hatId: item.decision.nextHatId,
      decision: item.decision
    };
    yield {
      type: "round.started",
      sessionId: input.sessionId,
      round: item.step.round,
      hatId: item.decision.nextHatId
    };
    yield {
      type: "agent.task.queued",
      sessionId: input.sessionId,
      hatId: item.decision.nextHatId,
      task: item.task
    };
    const runningState = startQueuedTask(input.runtime, item.task);
    yield {
      type: "agent.task.started",
      sessionId: input.sessionId,
      hatId: item.decision.nextHatId,
      task: {
        ...item.task,
        status: "running"
      }
    };
    yield {
      type: "agent.state.updated",
      sessionId: input.sessionId,
      hatId: item.decision.nextHatId,
      state: runningState
    };
  }

  const results = await Promise.all(
    running.map(async (item) => {
      const response = await input.deps.generateHatResponse({
        brief: input.brief,
        hatId: item.decision.nextHatId,
        round: item.step.round,
        objective: item.decision.objective,
        contextNodes: item.contextNodes
      });
      const node = buildNodeFromResponse({
        response,
        decision: item.decision,
        runtime: input.runtime,
        round: item.step.round,
        roundIndex: item.roundIndex,
        task: item.task
      });
      const doneTask: AgentTask = {
        ...item.task,
        status: "done"
      };
      const doneState = completeAgentTask(
        input.runtime,
        item.decision.nextHatId,
        doneTask,
        node
      );

      return {
        ...item,
        task: doneTask,
        node,
        doneState
      };
    })
  );

  for (const result of results) {
    yield {
      type: "agent.task.completed",
      sessionId: input.sessionId,
      hatId: result.decision.nextHatId,
      task: result.task
    };
    yield { type: "node.created", sessionId: input.sessionId, node: result.node };
    yield {
      type: "agent.state.updated",
      sessionId: input.sessionId,
      hatId: result.decision.nextHatId,
      state: result.doneState
    };
    for (const edge of buildWorkItemEdges({
      node: result.node,
      createdNodes: input.runtime.createdNodes,
      objective: result.decision.objective,
      hatId: result.decision.nextHatId,
      decision: result.decision
    })) {
      yield { type: "edge.created", sessionId: input.sessionId, edge };
    }
  }

  yield {
    type: "arbitration.started",
    sessionId: input.sessionId,
    hatId: "blue",
    groupId: input.groupId
  };
  const arbitrationResult = arbitrateParallelGroup(
    input.groupId,
    results.map((result) => result.task),
    results.map((result) => result.node)
  );
  yield {
    type: "arbitration.completed",
    sessionId: input.sessionId,
    hatId: "blue",
    groupId: input.groupId,
    result: arbitrationResult
  };
  const completedGroup = markParallelGroupCompleted(input.runtime, input.groupId);
  if (completedGroup) {
    yield {
      type: "parallel.group.completed",
      sessionId: input.sessionId,
      group: completedGroup
    };
  }
}

function buildNodeFromResponse(input: {
  response: HatResponsePayload;
  decision: OrchestrationDecision;
  runtime: ReturnType<typeof createSessionRuntime>;
  round: 1 | 2 | 3;
  roundIndex: number;
  task: AgentTask;
}) {
  const sourceNodeIds = resolveSourceNodeIds(
    input.runtime.createdNodes.map(({ id, title }) => ({ id, title })),
    input.response.sourceHints
  );
  const effectiveSourceNodeIds =
    sourceNodeIds.length > 0 ? sourceNodeIds : input.decision.dependsOnNodeIds;

  return buildWorkItemNode({
    response: input.response,
    hatId: input.decision.nextHatId,
    round: input.round,
    roundIndex: input.roundIndex,
    sourceNodeIds: effectiveSourceNodeIds,
    objective: input.decision.objective,
    taskId: input.task.id
  });
}

function withDecisionMode(
  decision: OrchestrationDecision,
  decisionMode: OrchestrationDecision["decisionMode"],
  parallelGroupId?: string,
  arbitrationResult?: ArbitrationResult
): OrchestrationDecision {
  return {
    ...decision,
    decisionMode,
    parallelGroupId,
    selectedTaskIds: arbitrationResult?.selectedTaskIds,
    rejectedTaskIds: arbitrationResult?.rejectedTaskIds
  };
}

function selectContextNodes(
  createdNodes: CanvasNode[],
  dependsOnNodeIds: string[]
): CanvasNode[] {
  if (dependsOnNodeIds.length === 0) {
    return [...createdNodes];
  }

  return dependsOnNodeIds.flatMap((nodeId) => {
    const node = createdNodes.find((candidate) => candidate.id === nodeId);
    return node ? [node] : [];
  });
}
