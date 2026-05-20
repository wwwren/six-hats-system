import { create } from "zustand";
import { runSixHatsWorkflow } from "../lib/mockWorkflow";
import type {
  BrainstormSession,
  BrainstormStreamEvent,
  HatId,
  WorkflowMode
} from "../types/brainstorm";

interface BrainstormState {
  mode: WorkflowMode;
  session: BrainstormSession | null;
  selectedNodeId: string | null;
  error: string | null;
  activeHatId: HatId | null;
  runWorkflow: (brief: string) => void;
  setMode: (mode: WorkflowMode) => void;
  applyStreamEvent: (event: BrainstormStreamEvent) => void;
  selectNode: (nodeId: string | null) => void;
  reset: () => void;
}

export const useBrainstormStore = create<BrainstormState>((set) => ({
  mode: "mock",
  session: null,
  selectedNodeId: null,
  error: null,
  activeHatId: null,
  runWorkflow: (brief) =>
    set({
      mode: "mock",
      session: runSixHatsWorkflow(brief),
      selectedNodeId: null,
      error: null,
      activeHatId: null
    }),
  setMode: (mode) => set({ mode }),
  applyStreamEvent: (event) =>
    set((state) => {
      switch (event.type) {
        case "session.started":
          return {
            mode: "live",
            session: {
              id: event.sessionId,
              brief: event.brief,
              status: "running",
              currentRound: 0,
              nodes: [],
              edges: [],
              createdAt: new Date().toISOString()
            },
            selectedNodeId: null,
            error: null,
            activeHatId: null
          };
        case "round.started":
          if (!state.session || state.session.id !== event.sessionId) {
            return state;
          }

          return {
            session: {
              ...state.session,
              currentRound: event.round,
              status: "running"
            },
            activeHatId: event.hatId,
            error: null
          };
        case "node.created":
          if (!state.session || state.session.id !== event.sessionId) {
            return state;
          }

          return {
            session: {
              ...state.session,
              nodes: [...state.session.nodes, event.node]
            }
          };
        case "edge.created":
          if (!state.session || state.session.id !== event.sessionId) {
            return state;
          }

          return {
            session: {
              ...state.session,
              edges: [...state.session.edges, event.edge]
            }
          };
        case "session.completed":
          if (!state.session || state.session.id !== event.sessionId) {
            return state;
          }

          return {
            session: {
              ...state.session,
              status: "complete",
              completedAt: event.completedAt
            },
            activeHatId: null,
            error: null
          };
        case "session.error":
          if (!state.session || state.session.id !== event.sessionId) {
            return state;
          }

          return {
            session: {
              ...state.session,
              status: "complete"
            },
            error: event.message,
            activeHatId: null
          };
        default:
          return state;
      }
    }),
  selectNode: (nodeId) => set({ selectedNodeId: nodeId }),
  reset: () =>
    set({
      mode: "mock",
      session: null,
      selectedNodeId: null,
      error: null,
      activeHatId: null
    })
}));
