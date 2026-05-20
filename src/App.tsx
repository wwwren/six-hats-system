import { useMemo, useState } from "react";
import { CanvasBoard } from "./components/canvas/CanvasBoard";
import { HatSidebar } from "./components/layout/HatSidebar";
import { TimelineBar } from "./components/layout/TimelineBar";
import { TopBar } from "./components/layout/TopBar";
import { TopicComposer } from "./components/layout/TopicComposer";
import { NodeDetailPanel } from "./components/panels/NodeDetailPanel";
import { useBrainstormStore } from "./store/useBrainstormStore";

const DEFAULT_BRIEF = "为 AI 健康助手设计首次问诊后的结果解释体验";

export default function App() {
  const [brief, setBrief] = useState(DEFAULT_BRIEF);
  const mode = useBrainstormStore((state) => state.mode);
  const session = useBrainstormStore((state) => state.session);
  const selectedNodeId = useBrainstormStore((state) => state.selectedNodeId);
  const error = useBrainstormStore((state) => state.error);
  const activeHatId = useBrainstormStore((state) => state.activeHatId);
  const runWorkflow = useBrainstormStore((state) => state.runWorkflow);
  const setMode = useBrainstormStore((state) => state.setMode);
  const selectNode = useBrainstormStore((state) => state.selectNode);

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

  const handleRunWorkflow = () => {
    runWorkflow(brief.trim() || DEFAULT_BRIEF);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-4 rounded-[32px] border border-slate-200 bg-[radial-gradient(circle,#dbe4f0_1px,transparent_1px)] bg-[size:18px_18px] p-4 lg:grid-cols-[240px_minmax(0,1fr)_340px]">
        <TopBar
          activeHatId={activeHatId}
          error={error}
          mode={mode}
          session={session}
        />
        <HatSidebar />
        <CanvasBoard
          edges={session?.edges ?? []}
          nodes={session?.nodes ?? []}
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
          <TimelineBar session={session} />
        </div>
      </div>
    </div>
  );
}
