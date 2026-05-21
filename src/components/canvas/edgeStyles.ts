import type { Edge } from "reactflow";
import type { CanvasEdge } from "../../types/brainstorm";

const relationColorMap: Record<CanvasEdge["relation"], string> = {
  supports: "#94a3b8",
  extends: "#60a5fa",
  challenges: "#f87171",
  summarizes: "#818cf8",
  transforms: "#34d399",
  highlights: "#fbbf24",
  "asks-for-evidence": "#c084fc",
  reframes: "#38bdf8",
  blocks: "#ef4444",
  prioritizes: "#fb923c",
  resolves: "#10b981"
};

export function toFlowEdge(edge: CanvasEdge): Edge {
  return toFlowEdgeWithFocus(edge);
}

export function toFlowEdgeWithFocus(
  edge: CanvasEdge,
  options?: {
    focusNodeIds?: string[];
  }
): Edge {
  const focusNodeIds = options?.focusNodeIds ?? [];
  const isFocused =
    focusNodeIds.length > 0 &&
    (focusNodeIds.includes(edge.source) || focusNodeIds.includes(edge.target));
  const isDeemphasized = focusNodeIds.length > 0 && !isFocused;

  return {
    id: edge.id,
    source: edge.source,
    target: edge.target,
    type: "smoothstep",
    label: edge.label,
    animated: edge.relation === "transforms" || edge.relation === "resolves",
    style: {
      stroke: relationColorMap[edge.relation],
      strokeWidth: isFocused ? 3 : 2.25,
      opacity: isDeemphasized ? 0.28 : 1
    },
    pathOptions: {
      borderRadius: 18,
      offset: 18
    },
    labelBgStyle: {
      fill: "#ffffff",
      fillOpacity: 0.92
    },
    labelBgPadding: [8, 4],
    labelBgBorderRadius: 999,
    labelStyle: {
      fill: isFocused ? "#334155" : "#64748b",
      fontSize: 11,
      fontWeight: 600
    }
  };
}
