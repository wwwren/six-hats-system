import { useMemo } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  type Edge,
  type Node
} from "reactflow";
import { EmptyState } from "../ui/EmptyState";
import { CanvasNodeCard } from "./CanvasNodeCard";
import { EdgeLegend } from "./EdgeLegend";
import { toFlowEdgeWithFocus } from "./edgeStyles";
import type {
  AgentTask,
  CanvasEdge,
  CanvasNode,
  OrchestrationDecision
} from "../../types/brainstorm";
import {
  getMissingSignalLabel,
  getObjectiveLabel
} from "../../lib/collaborationLabels";

interface CanvasBoardProps {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  currentRound?: 0 | 1 | 2 | 3;
  currentDecision?: OrchestrationDecision | null;
  decisionHistory?: OrchestrationDecision[];
  agentTasks?: Partial<Record<string, AgentTask>>;
  onNodeSelect: (nodeId: string) => void;
  onNodePositionChange: (
    nodeId: string,
    position: { x: number; y: number }
  ) => void;
}

type FlowCanvasNode = CanvasNode & {
  onSelect: (nodeId: string) => void;
};

const nodeTypes = {
  brainstorm: CanvasNodeCard
};

const isJsdomEnvironment =
  typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent);

const ROUND_SECTIONS = [
  {
    title: "Round 1",
    subtitle: "问题理解"
  },
  {
    title: "Round 2",
    subtitle: "多角度扩展"
  },
  {
    title: "Round 3",
    subtitle: "方案收敛"
  }
] as const;

export function CanvasBoard({
  nodes,
  edges,
  currentRound = 0,
  currentDecision = null,
  decisionHistory = [],
  agentTasks = {},
  onNodeSelect,
  onNodePositionChange
}: CanvasBoardProps) {
  const currentParallelGroupId =
    Object.values(agentTasks).find((task) => task?.status === "running" && task.groupId)
      ?.groupId ?? null;
  const activeTaskIds = Object.values(agentTasks)
    .filter((task) => task?.status === "running" && task.groupId === currentParallelGroupId)
    .map((task) => task.id);
  const focusNodeIds = [
    ...(currentDecision?.dependsOnNodeIds ?? []),
    ...nodes
      .filter((node) => node.taskId && activeTaskIds.includes(node.taskId))
      .map((node) => node.id)
  ];
  const recentBlockedCandidates =
    currentDecision?.blockedCandidates.length
      ? currentDecision.blockedCandidates
      : [...decisionHistory]
          .reverse()
          .find((decision) => decision.blockedCandidates.length > 0)
          ?.blockedCandidates ?? [];
  const blockedSlots = useMemo(
    () =>
      recentBlockedCandidates.reduce<
        Array<{
          signal: string;
          label: string;
          candidates: string[];
        }>
      >((slots, candidate) => {
        candidate.missingSignals.forEach((signal) => {
          const nextCandidate = `${candidate.hatId} · ${getObjectiveLabel(candidate.objective)}`;
          const existing = slots.find((slot) => slot.signal === signal);

          if (existing) {
            existing.candidates.push(nextCandidate);
            return;
          }

          slots.push({
            signal,
            label: getMissingSignalLabel(signal),
            candidates: [nextCandidate]
          });
        });

        return slots;
      }, []),
    [recentBlockedCandidates]
  );
  const flowNodes = useMemo<Node<FlowCanvasNode>[]>(
    () =>
      nodes.map((node) => ({
        id: node.id,
        type: "brainstorm",
        position: node.position,
        data: {
          ...node,
          isDependencyFocus: focusNodeIds.includes(node.id),
          isDeemphasized:
            focusNodeIds.length > 0 && !focusNodeIds.includes(node.id),
          onSelect: onNodeSelect
        }
      })),
    [focusNodeIds, nodes, onNodeSelect]
  );

  const flowEdges = useMemo<Edge[]>(
    () =>
      edges.map((edge) =>
        toFlowEdgeWithFocus(edge, {
          focusNodeIds
        })
      ),
    [edges, focusNodeIds]
  );

  if (nodes.length === 0) {
    return <EmptyState />;
  }

  return (
    <ReactFlowProvider>
      <div className="h-full min-h-[520px] overflow-hidden rounded-[28px] border border-slate-200 bg-white/80 shadow-sm">
        <ReactFlow
          edges={flowEdges}
          fitView
          fitViewOptions={{ padding: 0.18 }}
          nodes={flowNodes}
          nodeTypes={nodeTypes}
          onNodeDragStop={(_event, node) => {
            onNodePositionChange(node.id, node.position);
          }}
          proOptions={{ hideAttribution: true }}
          nodesDraggable={!isJsdomEnvironment}
          nodesConnectable={false}
          nodesFocusable={false}
          edgesFocusable={false}
          panOnDrag={!isJsdomEnvironment}
          panOnScroll={!isJsdomEnvironment}
          zoomOnDoubleClick={false}
          zoomOnPinch
          zoomOnScroll={!isJsdomEnvironment}
        >
          <Background
            color="#d7dfeb"
            gap={20}
            size={1.2}
            variant={BackgroundVariant.Dots}
          />
          <Panel position="top-center">
            <div className="mt-2 flex items-center gap-3 rounded-full border border-slate-200/80 bg-white/94 px-4 py-3 shadow-sm backdrop-blur">
              {ROUND_SECTIONS.map((section, index) => {
                const round = (index + 1) as 1 | 2 | 3;
                const isActive = currentRound === round;
                const isComplete = currentRound > round;

                return (
                  <div className="flex items-center gap-3" key={section.title}>
                    <div className="flex items-center gap-2">
                      <span
                        className={`grid h-7 w-7 place-items-center rounded-full text-[11px] font-semibold ${
                          isActive
                            ? "bg-indigo-500 text-white"
                            : isComplete
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {index + 1}
                      </span>
                      <div className="leading-tight">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                          {section.title}
                        </p>
                        <p className="text-xs font-medium text-slate-700">
                          {section.subtitle}
                        </p>
                      </div>
                    </div>
                    {index < ROUND_SECTIONS.length - 1 ? (
                      <div className="h-px w-10 bg-slate-200" />
                    ) : null}
                  </div>
                );
              })}
            </div>
          </Panel>
          <Panel position="top-right">
            <div className="mr-2 mt-2">
              <EdgeLegend />
            </div>
          </Panel>
          {currentDecision ? (
            <Panel position="top-left">
              <div className="ml-2 mt-2 w-[240px] rounded-[20px] border border-slate-200/90 bg-white/95 p-4 shadow-sm backdrop-blur">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  当前聚焦
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-800">
                  {currentDecision.nextHatId} · {getObjectiveLabel(currentDecision.objective)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  高亮当前 winner 依赖的节点和相关边，帮助快速定位蓝帽本轮判断依据。
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-600">
                  <span className="rounded-full bg-indigo-50 px-2 py-1 text-indigo-700">
                    依赖 {focusNodeIds.length}
                  </span>
                  <span className="rounded-full bg-rose-50 px-2 py-1 text-rose-700">
                    阻塞 {currentDecision.blockedCandidates.length}
                  </span>
                </div>
              </div>
            </Panel>
          ) : null}
          {blockedSlots.length ? (
            <Panel position="bottom-left">
              <div className="mb-16 ml-2 w-[260px] rounded-[20px] border border-slate-200/90 bg-white/95 p-4 shadow-sm backdrop-blur">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  待解锁输入
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  这些输入槽位尚未满足，相关候选仍处于 blocked 状态。
                </p>
                <div className="mt-3 grid gap-2">
                  {blockedSlots.map((slot) => (
                    <div
                      className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2"
                      key={slot.signal}
                    >
                      <p className="text-sm font-semibold text-slate-800">
                        {slot.label}
                      </p>
                      <p className="mt-1 text-[11px] text-rose-600">
                        {slot.signal}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        解锁后影响：{slot.candidates.join(" / ")}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </Panel>
          ) : null}
          <Controls />
        </ReactFlow>
      </div>
    </ReactFlowProvider>
  );
}
