import { useMemo } from "react";
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  type Edge,
  type Node
} from "reactflow";
import { EmptyState } from "../ui/EmptyState";
import { CanvasNodeCard } from "./CanvasNodeCard";
import { toFlowEdge } from "./edgeStyles";
import type { CanvasEdge, CanvasNode } from "../../types/brainstorm";

interface CanvasBoardProps {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  onNodeSelect: (nodeId: string) => void;
}

type FlowCanvasNode = CanvasNode & {
  onSelect: (nodeId: string) => void;
};

const nodeTypes = {
  brainstorm: CanvasNodeCard
};

export function CanvasBoard({
  nodes,
  edges,
  onNodeSelect
}: CanvasBoardProps) {
  const flowNodes = useMemo<Node<FlowCanvasNode>[]>(
    () =>
      nodes.map((node) => ({
        id: node.id,
        type: "brainstorm",
        position: node.position,
        data: {
          ...node,
          onSelect: onNodeSelect
        }
      })),
    [nodes, onNodeSelect]
  );

  const flowEdges = useMemo<Edge[]>(() => edges.map(toFlowEdge), [edges]);

  if (nodes.length === 0) {
    return <EmptyState />;
  }

  return (
    <ReactFlowProvider>
      <div className="h-full min-h-[520px] overflow-hidden rounded-[28px] border border-slate-200 bg-white/80 shadow-sm">
        <ReactFlow
          edges={flowEdges}
          fitView
          nodes={flowNodes}
          nodeTypes={nodeTypes}
          nodesDraggable={false}
          nodesConnectable={false}
          panOnDrag={false}
          panOnScroll={false}
          zoomOnDoubleClick={false}
          zoomOnPinch={false}
          zoomOnScroll={false}
        >
          <Background color="#dbe4f0" gap={20} />
          <MiniMap />
          <Controls />
        </ReactFlow>
      </div>
    </ReactFlowProvider>
  );
}
