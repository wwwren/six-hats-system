import { HAT_AGENTS } from "../../data/hats";
import {
  getNodeKindLabel,
  getObjectiveLabel,
  getWorkItemStatusLabel
} from "../../lib/collaborationLabels";
import type { CanvasNode } from "../../types/brainstorm";

interface NodeDetailPanelProps {
  node: CanvasNode | null;
  sourceTitles: string[];
}

export function NodeDetailPanel({
  node,
  sourceTitles
}: NodeDetailPanelProps) {
  const hat = HAT_AGENTS.find((item) => item.id === node?.hatId);
  const statusLabel = getWorkItemStatusLabel(node?.workItemStatus);

  return (
    <aside className="rounded-[28px] border border-slate-200 bg-white/90 p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-800">节点详情</h2>
      {node ? (
        <div className="mt-4 rounded-[24px] border border-slate-200 bg-white p-5">
          <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600">
            {hat?.name} · {getNodeKindLabel(node.kind)}
          </span>
          <h3 className="mt-4 text-3xl font-semibold text-slate-900">
            {node.title}
          </h3>
          <p className="mt-4 text-sm leading-7 text-slate-600">{node.content}</p>
          <div className="mt-6 space-y-3 text-sm">
            <DetailRow label="所属轮次" value={`Round ${node.round}`} />
            <DetailRow
              label="来源节点"
              value={sourceTitles.length > 0 ? sourceTitles.join("、") : "无"}
            />
            <DetailRow label="节点类型" value={getNodeKindLabel(node.kind)} />
            <DetailRow label="帽子角色" value={hat?.name ?? node.hatId} />
            <DetailRow label="工作项状态" value={statusLabel ?? "未标记"} />
            <DetailRow
              label="创建目标"
              value={getObjectiveLabel(node.createdFromDecisionObjective)}
            />
            <DetailRow label="关联任务" value={node.taskId ?? "未记录"} />
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-[24px] border border-dashed border-slate-200 bg-slate-50 p-5 text-sm leading-7 text-slate-500">
          点击画布中的节点后，这里会显示完整内容、来源节点、所属轮次和节点类型。
        </div>
      )}
    </aside>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-dashed border-slate-200 pb-3 last:border-b-0 last:pb-0">
      <span className="text-slate-500">{label}</span>
      <strong className="text-right font-semibold text-slate-800">{value}</strong>
    </div>
  );
}
