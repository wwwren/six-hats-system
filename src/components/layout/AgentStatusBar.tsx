import { HAT_AGENTS } from "../../data/hats";
import type {
  AgentState,
  AgentTask,
  HatId,
  ParallelTaskGroup
} from "../../types/brainstorm";

interface AgentStatusBarProps {
  agentStates: Partial<Record<HatId, AgentState>>;
  agentTasks: Partial<Record<HatId, AgentTask>>;
  parallelGroups: ParallelTaskGroup[];
}

const STATUS_LABELS: Record<AgentState["status"], string> = {
  idle: "空闲",
  running: "执行中",
  waiting: "等待中",
  done: "已完成"
};

const STATUS_STYLES: Record<AgentState["status"], string> = {
  idle: "bg-slate-100 text-slate-600 ring-slate-200",
  running: "bg-amber-100 text-amber-700 ring-amber-200",
  waiting: "bg-sky-100 text-sky-700 ring-sky-200",
  done: "bg-emerald-100 text-emerald-700 ring-emerald-200"
};

export function AgentStatusBar({
  agentStates,
  agentTasks,
  parallelGroups
}: AgentStatusBarProps) {
  return (
    <aside className="rounded-[28px] border border-slate-200 bg-white/90 p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-800">
        六帽角色与 Agent 状态
      </h2>
      <div className="mt-4 space-y-3">
        {HAT_AGENTS.map((hat) => {
          const state = agentStates[hat.id];
          const task = agentTasks[hat.id] ?? state?.lastTask;
          const status = state?.status ?? "idle";
          const group = parallelGroups.find(
            (candidate) =>
              task?.groupId &&
              candidate.id === task.groupId &&
              candidate.status !== "completed"
          );
          const statusLabel =
            status === "done" && group ? "已完成 / 等待仲裁" : STATUS_LABELS[status];

          return (
            <div
              className="rounded-2xl border border-slate-200 bg-white p-4"
              key={hat.id}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-base font-semibold text-slate-900">
                    {hat.name}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">{hat.description}</p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-medium ring-1 ${STATUS_STYLES[status]}`}
                >
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full"
                      data-testid="agent-status-dot"
                      style={{ backgroundColor: hat.color }}
                    />
                    <span>{statusLabel}</span>
                  </span>
                </span>
              </div>
              <div className="mt-3 text-sm text-slate-600">
                <p>{task?.objective ?? "waiting-for-task"}</p>
                {group ? (
                  <p className="mt-1 text-xs text-sky-600">group: {group.id}</p>
                ) : null}
                <p className="mt-1 text-xs text-slate-400">
                  outputs: {state?.lastOutputNodeIds.length ?? 0}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
