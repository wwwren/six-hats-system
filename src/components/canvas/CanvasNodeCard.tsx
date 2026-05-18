import type { NodeProps } from "reactflow";
import { Handle, Position } from "reactflow";
import { HAT_AGENTS } from "../../data/hats";
import type { CanvasNode } from "../../types/brainstorm";

type CanvasNodeCardData = CanvasNode & {
  onSelect: (nodeId: string) => void;
};

export function CanvasNodeCard({ data }: NodeProps<CanvasNodeCardData>) {
  const hat = HAT_AGENTS.find((item) => item.id === data.hatId);

  return (
    <div className="w-64 rounded-3xl border border-slate-200 bg-white px-4 py-4 shadow-sm">
      <Handle position={Position.Top} type="target" />
      <button
        className="block w-full cursor-pointer text-left"
        onClick={(event) => {
          event.stopPropagation();
          data.onSelect(data.id);
        }}
        type="button"
      >
        <div
          className="inline-flex rounded-full px-3 py-1 text-xs font-semibold"
          style={{
            color: hat?.color,
            backgroundColor: hat?.bgColor,
            border: `1px solid ${hat?.borderColor ?? "transparent"}`
          }}
        >
          {hat?.name}
        </div>
        <h3 className="mt-3 text-lg font-semibold text-slate-900">{data.title}</h3>
        <p className="mt-2 text-sm leading-6 text-slate-500">{data.summary}</p>
      </button>
      <Handle position={Position.Bottom} type="source" />
    </div>
  );
}
