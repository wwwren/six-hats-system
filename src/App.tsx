import { useEffect, useMemo, useRef, useState } from "react";
import { CanvasBoard } from "./components/canvas/CanvasBoard";
import { AgentStatusBar } from "./components/layout/AgentStatusBar";
import { TimelineBar } from "./components/layout/TimelineBar";
import { TopBar } from "./components/layout/TopBar";
import { TopicComposer } from "./components/layout/TopicComposer";
import { downloadPrdMarkdown } from "./lib/prd";
import { NodeDetailPanel } from "./components/panels/NodeDetailPanel";
import { startLiveWorkflow } from "./lib/liveWorkflow";
import { useBrainstormStore } from "./store/useBrainstormStore";

const DEFAULT_BRIEF = "为 AI 健康助手设计首次问诊后的结果解释体验";

export default function App() {
  const [brief, setBrief] = useState(DEFAULT_BRIEF);
  const liveCleanupRef = useRef<(() => void) | null>(null);
  const mode = useBrainstormStore((state) => state.mode);
  const session = useBrainstormStore((state) => state.session);
  const selectedNodeId = useBrainstormStore((state) => state.selectedNodeId);
  const error = useBrainstormStore((state) => state.error);
  const activeHatId = useBrainstormStore((state) => state.activeHatId);
  const currentDecision = useBrainstormStore((state) => state.currentDecision);
  const decisionHistory = useBrainstormStore((state) => state.decisionHistory);
  const agentStates = useBrainstormStore((state) => state.agentStates);
  const agentTasks = useBrainstormStore((state) => state.agentTasks);
  const parallelGroups = useBrainstormStore((state) => state.parallelGroups);
  const latestArbitration = useBrainstormStore((state) => state.latestArbitration);
  const activityLog = useBrainstormStore((state) => state.activityLog);
  const runWorkflow = useBrainstormStore((state) => state.runWorkflow);
  const applyStreamEvent = useBrainstormStore((state) => state.applyStreamEvent);
  const setMode = useBrainstormStore((state) => state.setMode);
  const selectNode = useBrainstormStore((state) => state.selectNode);
  const updateNodePosition = useBrainstormStore(
    (state) => state.updateNodePosition
  );

  const selectedNode = useMemo(
    () => session?.nodes.find((node) => node.id === selectedNodeId) ?? null,
    [selectedNodeId, session]
  );

  const sourceTitles = useMemo(() => {
    if (!selectedNode || !session) return [];

    return selectedNode.sourceNodeIds
      .map((id) => session.nodes.find((node) => node.id === id)?.title)
      .filter((title): title is string => Boolean(title));
  }, [selectedNode, session]);

  useEffect(() => {
    return () => {
      liveCleanupRef.current?.();
      liveCleanupRef.current = null;
    };
  }, []);

  const handleRunWorkflow = async () => {
    const nextBrief = brief.trim() || DEFAULT_BRIEF;

    liveCleanupRef.current?.();
    liveCleanupRef.current = null;

    if (mode === "mock") {
      runWorkflow(nextBrief);
      return;
    }

    try {
      liveCleanupRef.current = await startLiveWorkflow({
        brief: nextBrief,
        onEvent: applyStreamEvent
      });
    } catch (liveError) {
      const message =
        liveError instanceof Error ? liveError.message : "无法启动实时协作";

      applyStreamEvent({
        type: "session.started",
        sessionId: `live-error-${crypto.randomUUID()}`,
        brief: nextBrief
      });
      applyStreamEvent({
        type: "session.error",
        sessionId: useBrainstormStore.getState().session?.id ?? "",
        message
      });
    }
  };

  const handleExportPrd = () => {
    if (!session || session.status !== "complete") {
      return;
    }

    downloadPrdMarkdown(session);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-4 rounded-[32px] border border-slate-200 bg-[radial-gradient(circle,#dbe4f0_1px,transparent_1px)] bg-[size:18px_18px] p-4 lg:grid-cols-[240px_minmax(0,1fr)_340px]">
        <TopBar
          activeHatId={activeHatId}
          error={error}
          mode={mode}
          onExportPrd={handleExportPrd}
          session={session}
        />
        <div className="flex flex-col gap-4">
          <AgentStatusBar
            agentStates={agentStates}
            agentTasks={agentTasks}
            parallelGroups={parallelGroups}
          />
        </div>
        <CanvasBoard
          currentRound={session?.currentRound}
          currentDecision={currentDecision}
          decisionHistory={decisionHistory}
          agentTasks={agentTasks}
          edges={session?.edges ?? []}
          nodes={session?.nodes ?? []}
          onNodePositionChange={updateNodePosition}
          onNodeSelect={selectNode}
        />
        <NodeDetailPanel node={selectedNode} sourceTitles={sourceTitles} />
        <div className="lg:col-start-2 lg:row-start-3">
          <TopicComposer
            mode={mode}
            onChange={setBrief}
            onModeChange={setMode}
            onSubmit={handleRunWorkflow}
            value={brief}
          />
        </div>
        <div className="lg:col-span-3">
          <TimelineBar
            activityLog={activityLog}
            currentDecision={currentDecision}
            decisionHistory={decisionHistory}
            latestArbitration={latestArbitration}
            parallelGroups={parallelGroups}
            session={session}
          />
        </div>
      </div>
    </div>
  );
}
