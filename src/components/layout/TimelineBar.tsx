import type {
  ActivityLogEntry,
  ArbitrationResult,
  BrainstormSession,
  OrchestrationDecision,
  ParallelTaskGroup
} from "../../types/brainstorm";
import { getObjectiveLabel } from "../../lib/collaborationLabels";

interface TimelineBarProps {
  session: BrainstormSession | null;
  currentDecision: OrchestrationDecision | null;
  decisionHistory: OrchestrationDecision[];
  activityLog: ActivityLogEntry[];
  parallelGroups: ParallelTaskGroup[];
  latestArbitration: ArbitrationResult | null;
}

const rounds = [
  {
    title: "Round 1 · 问题理解",
    shortTitle: "问题理解"
  },
  {
    title: "Round 2 · 多角度扩展",
    shortTitle: "多角度扩展"
  },
  {
    title: "Round 3 · 方案收敛",
    shortTitle: "方案收敛"
  }
];

export function TimelineBar({
  session,
  currentDecision,
  decisionHistory,
  activityLog,
  parallelGroups,
  latestArbitration
}: TimelineBarProps) {
  const currentParallelGroup =
    parallelGroups.find((group) => group.status !== "completed") ?? null;
  const dependencyNodes =
    currentDecision && session
      ? currentDecision.dependsOnNodeIds.flatMap((nodeId) => {
          const node = session.nodes.find((candidate) => candidate.id === nodeId);
          return node ? [node] : [];
        })
      : [];
  const recentBlockedCandidates =
    currentDecision?.blockedCandidates.length
      ? currentDecision.blockedCandidates
      : [...decisionHistory]
          .reverse()
          .find((decision) => decision.blockedCandidates.length > 0)
          ?.blockedCandidates ?? [];
  const blockedPaths = recentBlockedCandidates.reduce<
    Array<{
      signal: string;
      candidates: string[];
    }>
  >((paths, candidate) => {
    candidate.missingSignals.forEach((signal) => {
      const existing = paths.find((path) => path.signal === signal);
      const candidateLabel = `${candidate.hatId} · ${candidate.objective}`;

      if (existing) {
        existing.candidates.push(candidateLabel);
        return;
      }

      paths.push({
        signal,
        candidates: [candidateLabel]
      });
    });

    return paths;
  }, []);

  return (
    <div className="rounded-[28px] border border-slate-200 bg-white/90 px-5 py-4 shadow-sm">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="min-w-[148px]">
          <h2 className="text-base font-semibold text-slate-800">协作进度</h2>
          <p className="mt-1 text-sm text-slate-500">
            {session?.currentRound
              ? `进行中：Round ${session.currentRound}`
              : session
                ? "从理解问题到收敛方案"
                : "等待 workflow 启动"}
          </p>
        </div>
        <div className="flex flex-1 items-center gap-3 overflow-x-auto">
          {rounds.map((round, index) => (
            <div className="flex items-center gap-3" key={round.title}>
              <div className="flex min-w-max items-center gap-3 rounded-full border border-slate-200 bg-slate-50 px-3 py-2">
                <span
                  className={`grid h-7 w-7 place-items-center rounded-full text-[11px] font-semibold ${
                    session?.currentRound === index + 1
                      ? "bg-indigo-500 text-white"
                      : session && session.currentRound > index + 1
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-white text-slate-500"
                  }`}
                >
                  {index + 1}
                </span>
                <div className="leading-tight">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                    {round.title.split(" · ")[0]}
                  </p>
                  <p className="text-sm font-medium text-slate-800">
                    {round.shortTitle}
                  </p>
                </div>
              </div>
              {index < rounds.length - 1 ? (
                <div
                  className={`h-px w-10 ${
                    session && session.currentRound > index + 1
                      ? "bg-emerald-200"
                      : "bg-slate-200"
                  }`}
                />
              ) : null}
            </div>
          ))}
        </div>
        </div>
        {currentParallelGroup || latestArbitration ? (
          <div className="rounded-3xl border border-slate-200 bg-slate-50/80 px-4 py-3">
            <div className="grid gap-3 lg:grid-cols-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  当前并行组
                </p>
                <p className="mt-1 text-sm font-medium text-slate-800">
                  {currentParallelGroup
                    ? `${currentParallelGroup.phase} · ${currentParallelGroup.status}`
                    : "当前没有运行中的并行组"}
                </p>
                {currentParallelGroup ? (
                  <p className="mt-1 text-xs text-slate-500">
                    组内任务数 {currentParallelGroup.taskIds.length}
                  </p>
                ) : null}
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  最新仲裁
                </p>
                <p className="mt-1 text-sm font-medium text-slate-800">
                  {latestArbitration
                    ? `${latestArbitration.groupId} -> ${getObjectiveLabel(latestArbitration.nextObjective)}`
                    : "等待蓝帽仲裁"}
                </p>
                {latestArbitration ? (
                  <p className="mt-1 text-xs text-slate-500">
                    纳入 {latestArbitration.selectedTaskIds.length} 个任务，未选中{" "}
                    {latestArbitration.rejectedTaskIds.length} 个
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
        <div className="rounded-3xl border border-slate-200 bg-slate-50/80 px-4 py-3">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                编排决策
              </p>
              <p className="mt-1 text-sm font-medium text-slate-800">
                {currentDecision
                  ? `当前由 ${currentDecision.nextHatId} 继续推进 ${currentDecision.objective}`
                  : "等待 runtime 生成下一步决策"}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {currentDecision?.explanation ?? "决策说明会在实时协作时显示在这里。"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {currentDecision?.reasonCodes.map((code) => (
                <span
                  className="rounded-full bg-white px-3 py-1 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200"
                  key={code}
                >
                  {code}
                </span>
              )) ?? null}
            </div>
          </div>
          {currentDecision ? (
            <div className="mt-3 flex flex-col gap-2 text-xs text-slate-500 lg:flex-row lg:gap-6">
              <p>
                候选步骤：
                <span className="ml-1 font-medium text-slate-700">
                  {currentDecision.candidateObjectives
                    .map((objective) => getObjectiveLabel(objective))
                    .join(" / ")}
                </span>
              </p>
              <p>
                依赖节点：
                <span className="ml-1 font-medium text-slate-700">
                  {currentDecision.dependsOnNodeIds.length}
                </span>
              </p>
              {currentDecision.winningFactors.length ? (
                <p>
                  胜出因素：
                  <span className="ml-1 font-medium text-slate-700">
                    {currentDecision.winningFactors.join(" / ")}
                  </span>
                </p>
              ) : null}
            </div>
          ) : null}
          {dependencyNodes.length ? (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-white px-3 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                依赖节点明细
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {dependencyNodes.map((node) => (
                  <div
                    className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2"
                    key={node.id}
                  >
                    <p className="text-sm font-medium text-slate-800">{node.title}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {node.hatId} · {getObjectiveLabel(node.createdFromDecisionObjective)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
          {currentDecision?.scores.length ? (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-white px-3 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                候选评分
              </p>
              <div className="mt-2 grid gap-2">
                {currentDecision.scores.map((candidate, index) => (
                  <div
                    className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2"
                    key={`${candidate.hatId}-${candidate.objective}`}
                  >
                    <div className="flex flex-col gap-1 lg:flex-row lg:items-center lg:justify-between">
                      <p className="text-sm font-medium text-slate-800">
                        {candidate.hatId} · {getObjectiveLabel(candidate.objective)}
                      </p>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-1 text-[11px] font-semibold ${
                            index === 0
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {index === 0 ? "winner" : "candidate"}
                        </span>
                        <p className="text-xs font-semibold text-slate-600">
                          score {candidate.total}
                        </p>
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {candidate.explanation}
                    </p>
                    {candidate.winningFactors.length ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {candidate.winningFactors.map((factor) => (
                          <span
                            className="rounded-full bg-white px-2 py-1 text-[11px] text-slate-500 ring-1 ring-slate-200"
                            key={factor}
                          >
                            {factor}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
          {recentBlockedCandidates.length ? (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-white px-3 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                阻塞候选
              </p>
              <div className="mt-2 grid gap-2">
                {recentBlockedCandidates.map((candidate) => (
                  <div
                    className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2"
                    key={`${candidate.hatId}-${candidate.objective}`}
                  >
                    <p className="text-sm font-medium text-slate-800">
                      {candidate.hatId} · {getObjectiveLabel(candidate.objective)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {candidate.explanation}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {candidate.missingSignals.map((signal) => (
                        <span
                          className="rounded-full bg-white px-2 py-1 text-[11px] text-rose-600 ring-1 ring-rose-100"
                          key={signal}
                        >
                          {signal}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
          {blockedPaths.length ? (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-white px-3 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                阻塞路径
              </p>
              <div className="mt-2 grid gap-2">
                {blockedPaths.map((path) => (
                  <div
                    className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2"
                    key={path.signal}
                  >
                    <p className="text-sm font-medium text-slate-800">
                      {path.signal}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      影响候选：{path.candidates.join(" / ")}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
        <div className="rounded-3xl border border-slate-200 bg-slate-50/80 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                运行轨迹
              </p>
              <p className="mt-1 text-sm text-slate-500">
                从蓝帽派单到节点产出的最近 {Math.min(activityLog.length, 10)} 条 runtime 事件
              </p>
            </div>
          </div>
          <div className="mt-3 grid gap-2">
            {activityLog.length ? (
              activityLog.slice(-10).map((entry) => (
                <div
                  className="flex flex-col gap-1 rounded-2xl border border-slate-200 bg-white px-3 py-2 lg:flex-row lg:items-center lg:justify-between"
                  key={entry.id}
                >
                  <div>
                    <p className="text-sm font-medium text-slate-800">
                      {entry.hatId} · {entry.title}
                    </p>
                    <p className="text-xs text-slate-500">{entry.detail}</p>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="rounded-full bg-slate-50 px-2 py-1 ring-1 ring-slate-200">
                      {entry.kind}
                    </span>
                    {entry.objective ? (
                      <span className="rounded-full bg-slate-50 px-2 py-1 ring-1 ring-slate-200">
                        {entry.objective}
                      </span>
                    ) : null}
                    {entry.status ? (
                      <span className="rounded-full bg-slate-50 px-2 py-1 ring-1 ring-slate-200">
                        {entry.status}
                      </span>
                    ) : null}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">
                runtime 事件会在 workflow 运行后连续显示在这里。
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
