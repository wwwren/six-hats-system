import type { NodeProps } from "reactflow";
import { Handle, Position } from "reactflow";
import { HAT_AGENTS } from "../../data/hats";
import {
  getNodeKindLabel,
  getWorkItemStatusLabel
} from "../../lib/collaborationLabels";
import type { CanvasNode } from "../../types/brainstorm";

type CanvasNodeCardData = CanvasNode & {
  onSelect: (nodeId: string) => void;
  isDependencyFocus?: boolean;
  isDeemphasized?: boolean;
};

export function CanvasNodeCard({ data }: NodeProps<CanvasNodeCardData>) {
  const hat = HAT_AGENTS.find((item) => item.id === data.hatId);
  const statusLabel = getWorkItemStatusLabel(data.workItemStatus);

  return (
    <div
      className={`w-[248px] rounded-[26px] border bg-white px-4 py-4 shadow-[0_10px_30px_rgba(15,23,42,0.06)] transition ${
        data.isDependencyFocus
          ? "border-indigo-300 ring-2 ring-indigo-100"
          : "border-slate-200"
      } ${data.isDeemphasized ? "opacity-55" : "opacity-100"}`}
    >
      <Handle position={Position.Top} type="target" />
      <button
        className="block w-full cursor-pointer text-left"
        onClick={(event) => {
          event.stopPropagation();
          data.onSelect(data.id);
        }}
        type="button"
      >
        <div className="flex items-start justify-between gap-3">
          <div
            className="inline-flex rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em]"
            style={{
              color: hat?.color,
              backgroundColor: hat?.bgColor,
              border: `1px solid ${hat?.borderColor ?? "transparent"}`
            }}
          >
            {hat?.name}
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-slate-500">
            {getNodeKindLabel(data.kind)}
          </span>
        </div>
        {statusLabel ? (
          <div className="mt-3 inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] text-emerald-700">
            {statusLabel}
          </div>
        ) : null}
        {data.isDependencyFocus ? (
          <div className="mt-2 inline-flex rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] text-indigo-700">
            当前依赖
          </div>
        ) : null}
        <h3 className="mt-4 text-[17px] font-semibold leading-6 text-slate-900">
          {data.title}
        </h3>
        <p className="mt-2 text-sm leading-6 text-slate-500">{data.summary}</p>
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
            Round {data.round}
          </span>
          <span className="text-[11px] text-slate-400">
            {data.sourceNodeIds.length > 0
              ? `${data.sourceNodeIds.length} 个来源`
              : "起始节点"}
          </span>
        </div>
      </button>
      <Handle position={Position.Bottom} type="source" />
    </div>
  );
}
