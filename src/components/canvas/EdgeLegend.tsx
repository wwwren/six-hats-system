import { getRelationLabel } from "../../lib/collaborationLabels";
import type { CanvasEdge } from "../../types/brainstorm";

const RELATIONS: CanvasEdge["relation"][] = [
  "supports",
  "reframes",
  "challenges",
  "blocks",
  "prioritizes",
  "summarizes",
  "resolves"
];

export function EdgeLegend() {
  return (
    <div className="w-[220px] rounded-[20px] border border-slate-200/90 bg-white/95 p-4 shadow-sm backdrop-blur">
      <h3 className="text-sm font-semibold text-slate-800">关系图例</h3>
      <div className="mt-3 space-y-2">
        {RELATIONS.map((relation) => (
          <div className="flex items-center justify-between gap-3" key={relation}>
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
              {relation}
            </span>
            <span className="text-xs text-slate-600">
              {getRelationLabel(relation)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
