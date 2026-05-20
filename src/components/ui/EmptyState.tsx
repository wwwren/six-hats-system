import { useBrainstormStore } from "../../store/useBrainstormStore";

export function EmptyState() {
  const mode = useBrainstormStore((state) => state.mode);

  return (
    <div className="flex h-full min-h-[360px] items-center justify-center rounded-[28px] border border-dashed border-slate-300 bg-white/80">
      <div className="max-w-md text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
          Brainstorm Canvas · {mode === "live" ? "Live" : "Mock"}
        </p>
        <h2 className="mt-3 text-2xl font-semibold text-slate-900">
          等待一个设计议题
        </h2>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          在下方输入问题后，你可以先用 Mock 模式快速预览协作流程，或切到 Live 模式为下一步真实流式协作做准备。
        </p>
      </div>
    </div>
  );
}
