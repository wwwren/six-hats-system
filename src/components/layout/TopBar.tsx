import type { BrainstormSession } from "../../types/brainstorm";

interface TopBarProps {
  session: BrainstormSession | null;
}

export function TopBar({ session }: TopBarProps) {
  return (
    <header className="col-span-3 flex items-center justify-between rounded-[28px] border border-slate-200/90 bg-white/90 px-6 py-4 shadow-sm backdrop-blur">
      <div className="flex items-center gap-4">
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
      <div className="hidden min-w-[420px] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 lg:block">
        {session?.brief ?? "当前示例话题：等待用户输入设计议题"}
      </div>
      <div className="flex items-center gap-3">
        <div className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600">
          {session ? "Mock Agents 已完成第 3 轮" : "Ready"}
        </div>
      </div>
    </header>
  );
}
