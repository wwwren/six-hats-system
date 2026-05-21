import type { AgentTask, ParallelTaskGroup } from "../types.js";

export function createParallelGroup(
  id: ParallelTaskGroup["id"],
  phase: ParallelTaskGroup["phase"],
  taskIds: string[]
): ParallelTaskGroup {
  return {
    id,
    phase,
    taskIds,
    status: "queued",
    arbitrationHatId: "blue"
  };
}

export function updateGroupStatus(
  group: ParallelTaskGroup,
  status: ParallelTaskGroup["status"]
): ParallelTaskGroup {
  return {
    ...group,
    status
  };
}

export function getTasksForGroup(tasks: AgentTask[], groupId: string): AgentTask[] {
  return tasks.filter((task) => task.groupId === groupId);
}
