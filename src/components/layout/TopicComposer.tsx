import type { WorkflowMode } from "../../types/brainstorm";
import { BriefComposer } from "../ui/BriefComposer";

interface TopicComposerProps {
  value: string;
  mode: WorkflowMode;
  onChange: (value: string) => void;
  onModeChange: (mode: WorkflowMode) => void;
  onSubmit: () => void;
}

export function TopicComposer({
  mode,
  onModeChange,
  ...composerProps
}: TopicComposerProps) {
  return (
    <div className="rounded-[28px] border border-slate-200 bg-white/90 p-4 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">执行模式</p>
          <p className="text-xs text-slate-500">
            先切换 UI 模式状态，Task 7 再接入真实 live 流。
          </p>
        </div>
        <div className="inline-flex rounded-full border border-slate-200 bg-white p-1">
          {(["mock", "live"] as const).map((nextMode) => {
            const isActive = nextMode === mode;
            return (
              <button
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-indigo-500 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
                key={nextMode}
                onClick={() => onModeChange(nextMode)}
                type="button"
              >
                {nextMode === "mock" ? "Mock" : "Live"}
              </button>
            );
          })}
        </div>
      </div>
      <BriefComposer {...composerProps} />
    </div>
  );
}
