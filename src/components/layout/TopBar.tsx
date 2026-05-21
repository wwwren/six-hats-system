import { HAT_AGENTS } from "../../data/hats";
import type { HatId, BrainstormSession, WorkflowMode } from "../../types/brainstorm";

interface TopBarProps {
  mode: WorkflowMode;
  session: BrainstormSession | null;
  activeHatId: HatId | null;
  error: string | null;
  onExportPrd: () => void;
}

const HAT_LABELS = Object.fromEntries(
  HAT_AGENTS.map((hat) => [hat.id, `${hat.name} · ${hat.description}`])
) as Record<HatId, string>;

export function TopBar({
  mode,
  session,
  activeHatId,
  error,
  onExportPrd
}: TopBarProps) {
  const modeLabel = mode === "live" ? "实时模式" : "Mock 模式";
  const roundLabel =
    session && session.currentRound > 0 ? `Round ${session.currentRound}` : "等待开始";
  const hatLabel = activeHatId ? HAT_LABELS[activeHatId] : "等待帽子发言";

  return (
    <header className="col-span-3 flex flex-col gap-4 rounded-[28px] border border-slate-200/90 bg-white/90 px-6 py-4 shadow-sm backdrop-blur lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-indigo-500 text-lg font-bold text-white">
          6H
        </div>
        <div>
          <h1 className="text-xl font-semibold">六帽协作系统</h1>
          <p className="text-sm text-slate-500">
            Design Brainstorm Workspace / Mock Agent Canvas
          </p>
        </div>
      </div>
      <div className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
        {session?.brief ?? "当前示例话题：等待用户输入设计议题"}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600">
          {modeLabel}
        </div>
        <div className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600">
          {roundLabel}
        </div>
        <div className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600">
          {activeHatId ? `${activeHatId} hat · ${hatLabel}` : hatLabel}
        </div>
        <div className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600">
          {session?.status === "complete"
            ? "本轮已完成"
            : session
              ? "协作进行中"
              : "Ready"}
        </div>
        <div
          className={`rounded-2xl border px-4 py-2 text-sm ${
            error
              ? "border-rose-200 bg-rose-50 text-rose-600"
              : "border-emerald-200 bg-emerald-50 text-emerald-600"
          }`}
        >
          {error ?? "当前无错误"}
        </div>
        <button
          className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          disabled={session?.status !== "complete"}
          onClick={onExportPrd}
          type="button"
        >
          导出 PRD
        </button>
      </div>
    </header>
  );
}
