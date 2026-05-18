import type { Edge } from "reactflow";
import type { CanvasEdge } from "../../types/brainstorm";

const relationColorMap: Record<CanvasEdge["relation"], string> = {
  supports: "#94a3b8",
  extends: "#60a5fa",
  challenges: "#f87171",
  summarizes: "#818cf8",
  transforms: "#34d399",
  highlights: "#fbbf24"
};

export function toFlowEdge(edge: CanvasEdge): Edge {
  return {
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label,
    animated: edge.relation === "transforms",
    style: {
      stroke: relationColorMap[edge.relation],
      strokeWidth: 2
    },
    labelStyle: {
      fill: "#64748b",
      fontSize: 12
    }
  };
}
