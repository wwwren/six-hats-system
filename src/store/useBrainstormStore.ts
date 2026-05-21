import { create } from "zustand";
import {
  buildMockActivityLog,
  buildMockDecisionHistory,
  runSixHatsWorkflow
} from "../lib/mockWorkflow";
import type {
  ActivityLogEntry,
  OrchestrationDecision,
  AgentState,
  AgentTask,
  ArbitrationResult,
  BrainstormSession,
  BrainstormStreamEvent,
  HatId,
  NodeKind,
  ParallelTaskGroup,
  WorkflowMode
} from "../types/brainstorm";

interface BrainstormState {
  mode: WorkflowMode;
  session: BrainstormSession | null;
  selectedNodeId: string | null;
  error: string | null;
  activeHatId: HatId | null;
  currentDecision: OrchestrationDecision | null;
  decisionHistory: OrchestrationDecision[];
  agentStates: Partial<Record<HatId, AgentState>>;
  agentTasks: Partial<Record<HatId, AgentTask>>;
  parallelGroups: ParallelTaskGroup[];
  latestArbitration: ArbitrationResult | null;
  activityLog: ActivityLogEntry[];
  runWorkflow: (brief: string) => void;
  setMode: (mode: WorkflowMode) => void;
  applyStreamEvent: (event: BrainstormStreamEvent) => void;
  updateNodePosition: (
    nodeId: string,
    position: { x: number; y: number }
  ) => void;
  selectNode: (nodeId: string | null) => void;
  reset: () => void;
}

export const useBrainstormStore = create<BrainstormState>((set) => ({
  mode: "mock",
  session: null,
  selectedNodeId: null,
  error: null,
  activeHatId: null,
  currentDecision: null,
  decisionHistory: [],
  agentStates: {},
  agentTasks: {},
  parallelGroups: [],
  latestArbitration: null,
  activityLog: [],
  runWorkflow: (brief) =>
    set(() => {
      const session = runSixHatsWorkflow(brief);
      const decisionHistory = buildMockDecisionHistory(session);
      const activityLog = buildMockActivityLog(session, decisionHistory);
      const agentStates = Object.fromEntries(
        ["blue", "white", "red", "yellow", "black", "green"].map((hatId) => [
          hatId,
          {
            id: hatId,
            status: "done",
            memory: {
              observations: session.nodes
                .filter((node) => node.hatId === hatId)
                .map((node) => node.summary),
              referencedNodeIds: session.nodes
                .filter((node) => node.hatId === hatId)
                .flatMap((node) => node.sourceNodeIds),
              constraints: []
            },
            lastTask: undefined,
            lastOutputNodeIds: session.nodes
              .filter((node) => node.hatId === hatId)
              .map((node) => node.id)
          }
        ])
      ) as Partial<Record<HatId, AgentState>>;

      return {
        mode: "mock",
        session,
        selectedNodeId: null,
        error: null,
        activeHatId: null,
        currentDecision: decisionHistory.at(-1) ?? null,
        decisionHistory,
        agentStates,
        agentTasks: {},
        parallelGroups: [],
        latestArbitration: null,
        activityLog
      };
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
            activeHatId: null,
            currentDecision: null,
            decisionHistory: [],
            agentStates: {},
            agentTasks: {},
            parallelGroups: [],
            latestArbitration: null,
            activityLog: []
          };
        case "orchestration.decision":
          if (!state.session || state.session.id !== event.sessionId) {
            return state;
          }

          return {
            currentDecision: event.decision,
            decisionHistory: [...state.decisionHistory, event.decision],
            activityLog: appendActivityLog(state.activityLog, {
              id: `${event.sessionId}-decision-${state.activityLog.length + 1}`,
              hatId: event.hatId,
              kind: "decision",
              title: `Blue assigned ${event.decision.nextHatId}`,
              detail: event.decision.explanation,
              objective: event.decision.objective
            })
          };
        case "agent.task.queued":
        case "agent.task.started":
        case "agent.task.completed":
          if (!state.session || state.session.id !== event.sessionId) {
            return state;
          }

          return {
            agentTasks: {
              ...state.agentTasks,
              [event.hatId]: event.task
            },
            activityLog: appendActivityLog(state.activityLog, {
              id: `${event.sessionId}-task-${state.activityLog.length + 1}`,
              hatId: event.hatId,
              kind: "task",
              title: `${event.hatId} task ${event.task.status}`,
              detail: `${event.task.objective}${event.task.groupId ? ` · ${event.task.groupId}` : ""}`,
              objective: event.task.objective
            })
          };
        case "agent.state.updated":
          if (!state.session || state.session.id !== event.sessionId) {
            return state;
          }

          return {
            agentStates: {
              ...state.agentStates,
              [event.hatId]: event.state
            },
            activityLog: appendActivityLog(state.activityLog, {
              id: `${event.sessionId}-state-${state.activityLog.length + 1}`,
              hatId: event.hatId,
              kind: "state",
              title: `${event.hatId} ${event.state.status}`,
              detail:
                event.state.lastTask?.objective ??
                event.state.lastOutputNodeIds.at(-1) ??
                "state-updated",
              objective: event.state.lastTask?.objective,
              status: event.state.status
            })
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
        case "parallel.group.started":
        case "parallel.group.completed":
          if (!state.session || state.session.id !== event.sessionId) {
            return state;
          }

          return {
            parallelGroups: upsertParallelGroup(state.parallelGroups, event.group),
            activityLog: appendActivityLog(state.activityLog, {
              id: `${event.sessionId}-${event.type}-${event.group.id}`,
              hatId: "blue",
              kind: "decision",
              title:
                event.type === "parallel.group.started"
                  ? `parallel ${event.group.phase} started`
                  : `parallel ${event.group.phase} completed`,
              detail: `${event.group.taskIds.length} tasks`,
              objective: undefined
            })
          };
        case "arbitration.started":
          if (!state.session || state.session.id !== event.sessionId) {
            return state;
          }

          return {
            activeHatId: "blue",
            activityLog: appendActivityLog(state.activityLog, {
              id: `${event.sessionId}-arbitration-started-${event.groupId}`,
              hatId: "blue",
              kind: "decision",
              title: `arbitration started`,
              detail: event.groupId
            })
          };
        case "arbitration.completed":
          if (!state.session || state.session.id !== event.sessionId) {
            return state;
          }

          return {
            latestArbitration: event.result,
            activityLog: appendActivityLog(state.activityLog, {
              id: `${event.sessionId}-arbitration-completed-${event.groupId}`,
              hatId: "blue",
              kind: "decision",
              title: `arbitration completed`,
              detail: `${event.groupId} -> ${event.result.nextObjective}`,
              objective: event.result.nextObjective
            })
          };
        case "node.created":
          if (!state.session || state.session.id !== event.sessionId) {
            return state;
          }

          return {
            session: {
              ...state.session,
              nodes: [...state.session.nodes, event.node]
            },
            activityLog: appendActivityLog(state.activityLog, {
              id: `${event.sessionId}-node-${event.node.id}`,
              hatId: event.node.hatId,
              kind: "node",
              title: event.node.title,
              detail: event.node.kind,
              objective: inferObjectiveFromNodeKind(event.node.kind)
            })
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
            currentDecision: null,
            error: null
          };
        case "session.error":
          if (!state.session || state.session.id !== event.sessionId) {
            return state;
          }

          return {
            session: state.session,
            error: event.message,
            activeHatId: null
          };
        default:
          return state;
      }
    }),
  updateNodePosition: (nodeId, position) =>
    set((state) => {
      if (!state.session) {
        return state;
      }

      return {
        session: {
          ...state.session,
          nodes: state.session.nodes.map((node) =>
            node.id === nodeId
              ? {
                  ...node,
                  position
                }
              : node
          )
        }
      };
    }),
  selectNode: (nodeId) => set({ selectedNodeId: nodeId }),
  reset: () =>
    set({
      mode: "mock",
      session: null,
      selectedNodeId: null,
      error: null,
      activeHatId: null,
      currentDecision: null,
      decisionHistory: [],
      agentStates: {},
      agentTasks: {},
      parallelGroups: [],
      latestArbitration: null,
      activityLog: []
    })
}));

function appendActivityLog(
  activityLog: ActivityLogEntry[],
  entry: ActivityLogEntry
): ActivityLogEntry[] {
  return [...activityLog, entry].slice(-20);
}

function inferObjectiveFromNodeKind(
  kind: NodeKind
): OrchestrationDecision["objective"] | undefined {
  switch (kind) {
    case "task":
      return "task-definition";
    case "fact":
      return "fact-finding";
    case "emotion":
      return "emotion-insight";
    case "opportunity":
      return "value-opportunity";
    case "risk":
      return "risk-assessment";
    case "idea":
      return "idea-generation";
    case "summary":
      return "synthesis-summary";
    case "direction":
      return "design-direction";
    case "recommendation":
      return "prd-recommendation";
    default:
      return undefined;
  }
}

function upsertParallelGroup(
  groups: ParallelTaskGroup[],
  nextGroup: ParallelTaskGroup
): ParallelTaskGroup[] {
  const existingIndex = groups.findIndex((group) => group.id === nextGroup.id);

  if (existingIndex === -1) {
    return [...groups, nextGroup];
  }

  return groups.map((group) => (group.id === nextGroup.id ? nextGroup : group));
}
