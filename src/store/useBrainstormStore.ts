import { create } from "zustand";
import { runSixHatsWorkflow } from "../lib/mockWorkflow";
import type { BrainstormSession } from "../types/brainstorm";

interface BrainstormState {
  session: BrainstormSession | null;
  selectedNodeId: string | null;
  runWorkflow: (brief: string) => void;
  selectNode: (nodeId: string | null) => void;
  reset: () => void;
}

export const useBrainstormStore = create<BrainstormState>((set) => ({
  session: null,
  selectedNodeId: null,
  runWorkflow: (brief) =>
    set({
      session: runSixHatsWorkflow(brief),
      selectedNodeId: null
    }),
  selectNode: (nodeId) => set({ selectedNodeId: nodeId }),
  reset: () => set({ session: null, selectedNodeId: null })
}));
