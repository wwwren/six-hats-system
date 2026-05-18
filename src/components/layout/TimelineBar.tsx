import type { BrainstormSession } from "../../types/brainstorm";

interface TimelineBarProps {
  session: BrainstormSession | null;
}

const rounds = [
  {
    title: "Round 1 · 问题理解",
    description: "蓝帽定义问题，白帽补充事实，红帽补充情绪。"
  },
  {
    title: "Round 2 · 多角度扩展",
    description: "黄帽找价值，黑帽找风险，绿帽找创意。"
  },
  {
    title: "Round 3 · 方案收敛",
    description: "蓝帽整合输出，完成价值与风险标记。"
  }
];

export function TimelineBar({ session }: TimelineBarProps) {
  return (
    <div className="rounded-[28px] border border-slate-200 bg-white/90 p-4 shadow-sm">
      <div className="flex items-center gap-4">
        <div className="min-w-[128px]">
          <h2 className="text-lg font-semibold text-slate-800">协作轮次</h2>
          <p className="mt-1 text-sm text-slate-500">
            {session ? "从理解问题到收敛方案" : "等待 workflow 启动"}
          </p>
        </div>
        <div className="grid flex-1 gap-3 md:grid-cols-3">
          {rounds.map((round, index) => (
            <div
              className="rounded-2xl border border-slate-200 bg-white p-4"
              key={round.title}
            >
              <p className="text-sm font-semibold text-slate-900">{round.title}</p>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                {round.description}
              </p>
              <span className="mt-3 inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-600">
                {session && session.currentRound >= index + 1 ? "已完成" : "待执行"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
