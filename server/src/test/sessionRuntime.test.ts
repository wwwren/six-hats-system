import { describe, expect, it } from "vitest";

import { createAgentTask } from "../agents/agentTask.js";
import { createSessionRuntime, queueAgentTask, startQueuedTask, completeQueuedTask } from "../services/sessionRuntime.js";

describe("sessionRuntime", () => {
  it("tracks pending, in-flight, and completed tasks for parallel execution", () => {
    const runtime = createSessionRuntime();
    const task = createAgentTask({
      assignedTo: "white",
      objective: "fact-finding",
      promptContextNodeIds: ["r1-blue-1"],
      requestedBy: "blue",
      groupId: "group-a",
      dependsOnTaskIds: []
    });

    queueAgentTask(runtime, task);
    expect(runtime.pendingTasks.map((candidate) => candidate.id)).toEqual([task.id]);

    const runningState = startQueuedTask(runtime, task);
    expect(runtime.pendingTasks).toHaveLength(0);
    expect(runtime.inFlightTasks.map((candidate) => candidate.id)).toEqual([task.id]);
    expect(runningState.status).toBe("running");

    completeQueuedTask(runtime, "white", task, {
      id: "r1-white-1",
      summary: "summary",
      sourceNodeIds: ["r1-blue-1"]
    });
    expect(runtime.inFlightTasks).toHaveLength(0);
    expect(runtime.completedTaskIds).toEqual([task.id]);
    expect(runtime.createdNodes).toHaveLength(1);
  });
});
