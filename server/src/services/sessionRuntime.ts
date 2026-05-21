import type {
  AgentTask,
  CanvasNode,
  HatId,
  OrchestrationDecision,
  ParallelTaskGroup
} from "../types.js";

import {
  createAgentRegistry,
  type AgentRegistry
} from "../agents/agentRegistry.js";
import {
  markAgentDone,
  markAgentRunning,
  type AgentState
} from "../agents/agentState.js";
import { createAgentTask } from "../agents/agentTask.js";
import { createParallelGroup, updateGroupStatus } from "../runtime/taskQueue.js";

export interface SessionRuntime {
  agentStates: AgentRegistry;
  createdNodes: CanvasNode[];
  pendingTasks: AgentTask[];
  inFlightTasks: AgentTask[];
  completedTaskIds: string[];
  parallelGroups: ParallelTaskGroup[];
  awaitingArbitration: string[];
}

export function createSessionRuntime(): SessionRuntime {
  return {
    agentStates: createAgentRegistry(),
    createdNodes: [],
    pendingTasks: [],
    inFlightTasks: [],
    completedTaskIds: [],
    parallelGroups: [],
    awaitingArbitration: []
  };
}

export function queueAgentTask(runtime: SessionRuntime, task: AgentTask): AgentTask {
  runtime.pendingTasks.push(task);
  return task;
}

export function startQueuedTask(
  runtime: SessionRuntime,
  task: AgentTask
): AgentState {
  runtime.pendingTasks = runtime.pendingTasks.filter(
    (candidate) => candidate.id !== task.id
  );
  const runningTask: AgentTask = {
    ...task,
    status: "running"
  };
  runtime.inFlightTasks.push(runningTask);
  const state = markAgentRunning(runtime.agentStates[task.assignedTo], runningTask);
  runtime.agentStates[task.assignedTo] = state;
  return state;
}

export function completeQueuedTask(
  runtime: SessionRuntime,
  hatId: HatId,
  task: AgentTask,
  node: Pick<CanvasNode, "id" | "summary" | "sourceNodeIds">
): AgentState {
  runtime.inFlightTasks = runtime.inFlightTasks.filter(
    (candidate) => candidate.id !== task.id
  );
  runtime.completedTaskIds.push(task.id);
  runtime.createdNodes.push(node as CanvasNode);
  const doneTask: AgentTask = {
    ...task,
    status: "done"
  };
  const state = markAgentDone(runtime.agentStates[hatId], doneTask, node);
  runtime.agentStates[hatId] = state;
  return state;
}

export function registerParallelGroup(
  runtime: SessionRuntime,
  phase: ParallelTaskGroup["phase"],
  taskIds: string[]
): ParallelTaskGroup {
  const group = createParallelGroup(phase, phase, taskIds);
  const runningGroup = updateGroupStatus(group, "running");
  runtime.parallelGroups.push(runningGroup);
  return runningGroup;
}

export function markParallelGroupAwaitingArbitration(
  runtime: SessionRuntime,
  groupId: string
): ParallelTaskGroup | undefined {
  runtime.awaitingArbitration.push(groupId);
  runtime.parallelGroups = runtime.parallelGroups.map((group) =>
    group.id === groupId ? updateGroupStatus(group, "awaiting-arbitration") : group
  );
  return runtime.parallelGroups.find((group) => group.id === groupId);
}

export function markParallelGroupCompleted(
  runtime: SessionRuntime,
  groupId: string
): ParallelTaskGroup | undefined {
  runtime.awaitingArbitration = runtime.awaitingArbitration.filter(
    (candidate) => candidate !== groupId
  );
  runtime.parallelGroups = runtime.parallelGroups.map((group) =>
    group.id === groupId ? updateGroupStatus(group, "completed") : group
  );
  return runtime.parallelGroups.find((group) => group.id === groupId);
}

export function beginAgentTask(
  runtime: SessionRuntime,
  decision: OrchestrationDecision,
  requestedBy: HatId,
  contextNodes: CanvasNode[]
): { task: AgentTask; state: AgentState } {
  const task = createAgentTask({
    assignedTo: decision.nextHatId,
    objective: decision.objective,
    promptContextNodeIds: contextNodes.map((node) => node.id),
    requestedBy,
    groupId: decision.parallelGroupId,
    dependsOnTaskIds: []
  });
  queueAgentTask(runtime, task);
  const state = startQueuedTask(runtime, task);

  return { task, state };
}

export function completeAgentTask(
  runtime: SessionRuntime,
  hatId: HatId,
  task: AgentTask,
  node: CanvasNode
): AgentState {
  return completeQueuedTask(runtime, hatId, task, node);
}
