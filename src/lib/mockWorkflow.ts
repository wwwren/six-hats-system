import { getNodePosition } from "./layout";
import {
  getEdgeRelationForObjective,
  getWorkItemStatusForObjective
} from "../../shared/workItemSemantics.js";
import type {
  ActivityLogEntry,
  BrainstormSession,
  CanvasEdge,
  CanvasNode,
  EdgeRelation,
  HatId,
  MockHatOutput,
  NodeKind,
  OrchestrationDecision
} from "../types/brainstorm";

const ROUND_CONFIG: Record<
  1 | 2 | 3,
  Array<{
    hatId: HatId;
    kind: NodeKind;
    title: string;
    summaryPrefix: string;
    contentPrefix: string;
    priority?: "high" | "medium" | "low";
    tags: string[];
  }>
> = {
  1: [
    {
      hatId: "blue",
      kind: "task",
      title: "任务定义",
      summaryPrefix: "明确需要解决的问题框架与目标。",
      contentPrefix: "蓝帽负责拆解题目并明确 brainstorm 输出边界。",
      tags: ["scope", "goal"]
    },
    {
      hatId: "white",
      kind: "fact",
      title: "事实信息",
      summaryPrefix: "梳理用户背景、约束条件与客观输入。",
      contentPrefix: "白帽提取与问题直接相关的事实、限制和前提。",
      tags: ["fact", "context"]
    },
    {
      hatId: "red",
      kind: "emotion",
      title: "情绪洞察",
      summaryPrefix: "识别用户可能的情绪与隐性诉求。",
      contentPrefix: "红帽补充用户焦虑、期待与感受维度。",
      tags: ["emotion", "need"]
    }
  ],
  2: [
    {
      hatId: "yellow",
      kind: "opportunity",
      title: "价值机会",
      summaryPrefix: "从问题中识别正向价值与收益空间。",
      contentPrefix: "黄帽基于已有输入提炼潜在价值和业务机会。",
      tags: ["value", "opportunity"]
    },
    {
      hatId: "black",
      kind: "risk",
      title: "关键风险",
      summaryPrefix: "识别限制、误解与失败风险。",
      contentPrefix: "黑帽从边界条件与错误成本出发标记风险。",
      tags: ["risk", "constraint"],
      priority: "high"
    },
    {
      hatId: "green",
      kind: "idea",
      title: "创意发散",
      summaryPrefix: "提出多个设计方向与交互机会。",
      contentPrefix: "绿帽将事实与情绪转化为设计概念和想法。",
      tags: ["idea", "design"]
    }
  ],
  3: [
    {
      hatId: "blue",
      kind: "summary",
      title: "阶段汇总",
      summaryPrefix: "汇总前两轮的主要发现和方向。",
      contentPrefix: "蓝帽对现有节点进行归纳与结构化整理。",
      tags: ["summary", "alignment"]
    },
    {
      hatId: "green",
      kind: "direction",
      title: "设计方向",
      summaryPrefix: "补充一个更可执行的界面方向。",
      contentPrefix: "绿帽将创意收敛成可视化与交互层建议。",
      tags: ["direction", "ui"]
    },
    {
      hatId: "black",
      kind: "risk",
      title: "高风险方案标记",
      summaryPrefix: "指出需要谨慎落地的设计点。",
      contentPrefix: "黑帽标记风险较高、解释成本较高或可能失败的方案。",
      tags: ["risk", "warning"],
      priority: "high"
    },
    {
      hatId: "yellow",
      kind: "opportunity",
      title: "高价值方案标记",
      summaryPrefix: "强调最值得推进的价值点。",
      contentPrefix: "黄帽识别 ROI 更高、用户收益更明确的方向。",
      tags: ["value", "priority"],
      priority: "high"
    },
    {
      hatId: "blue",
      kind: "recommendation",
      title: "PRD 最终方案",
      summaryPrefix: "生成最终可交付的 PRD 方案建议。",
      contentPrefix: `# PRD 方案草案

## 背景与目标
- 基于六帽结果整理核心目标与问题边界

## 核心功能
- 输出分层信息结构、关键信息说明与下一步行动

## 风险与待确认项
- 标记解释成本、信任风险与待验证信息`,
      tags: ["recommendation", "delivery"]
    }
  ]
};

export function generateMockHatOutput(
  hatId: HatId,
  round: 1 | 2 | 3,
  contextNodes: CanvasNode[],
  brief: string
): MockHatOutput {
  const config =
    ROUND_CONFIG[round].find((item) => item.hatId === hatId) ??
    ROUND_CONFIG[round][0];

  const sourceNodeIds =
    contextNodes.length === 0
      ? []
      : contextNodes
          .slice(-Math.min(2, contextNodes.length))
          .map((node) => node.id);

  return {
    hatId,
    round,
    kind: config.kind,
    title: config.title,
    summary: `${config.summaryPrefix} 题目：${brief}`,
    content:
      config.kind === "recommendation"
        ? `${config.contentPrefix}

## 当前设计议题
- ${brief}`
        : `${config.contentPrefix} 当前设计议题是“${brief}”。`,
    sourceNodeIds,
    tags: config.tags,
    priority: config.priority
  };
}

export function convertAgentOutputToNodes(
  outputs: MockHatOutput[],
  round: 1 | 2 | 3
): CanvasNode[] {
  return outputs.map((output, index) => ({
    id: `r${round}-${output.hatId}-${index + 1}`,
    hatId: output.hatId,
    round: output.round,
    kind: output.kind,
    title: output.title,
    summary: output.summary,
    content: output.content,
    sourceNodeIds: output.sourceNodeIds,
    tags: output.tags,
    priority: output.priority,
    position: getNodePosition(output.hatId, round, index)
  }));
}

export function generateEdgesBetweenNodes(nodes: CanvasNode[]): CanvasEdge[] {
  const edges: CanvasEdge[] = [];

  nodes.forEach((node) => {
    const relation = getEdgeRelationForObjective(
      node.createdFromDecisionObjective ?? "fact-finding"
    );

    node.sourceNodeIds.forEach((sourceId, index) => {
      edges.push({
        id: `${sourceId}-${node.id}-${index}`,
        source: sourceId,
        target: node.id,
        relation,
        label: relation,
        createdByHatId: node.hatId,
        evidenceLevel:
          relation === "summarizes" || relation === "resolves"
            ? "derived"
            : "direct"
      });
    });
  });

  return edges;
}

export function runSixHatsWorkflow(brief: string): BrainstormSession {
  const round1 = [
    generateMockHatOutput("blue", 1, [], brief),
    generateMockHatOutput("white", 1, [], brief),
    generateMockHatOutput("red", 1, [], brief)
  ];
  const round1Nodes = convertAgentOutputToNodes(round1, 1);

  const round2 = [
    generateMockHatOutput("yellow", 2, round1Nodes, brief),
    generateMockHatOutput("black", 2, round1Nodes, brief),
    generateMockHatOutput("green", 2, round1Nodes, brief)
  ];
  const round2Nodes = convertAgentOutputToNodes(round2, 2);

  const context = [...round1Nodes, ...round2Nodes];
  const round3 = [
    generateMockHatOutput("blue", 3, context, brief),
    generateMockHatOutput("green", 3, context, brief),
    generateMockHatOutput("black", 3, context, brief),
    generateMockHatOutput("yellow", 3, context, brief),
    generateMockHatOutput("blue", 3, context, brief)
  ];
  const round3Nodes = convertAgentOutputToNodes(round3, 3);

  const rawNodes = [...round1Nodes, ...round2Nodes, ...round3Nodes];
  const rawSession: BrainstormSession = {
    id: crypto.randomUUID(),
    brief,
    status: "complete",
    currentRound: 3,
    nodes: rawNodes,
    edges: [],
    createdAt: new Date().toISOString(),
    completedAt: new Date().toISOString()
  };
  const decisions = buildMockDecisionHistory(rawSession);
  const nodes = rawNodes.map((node, index) => {
    const decision = decisions[index];

    if (!decision) {
      return node;
    }

    return {
      ...node,
      workItemStatus: getWorkItemStatusForObjective(decision.objective),
      taskId: `mock-task-${index + 1}`,
      createdFromDecisionObjective: decision.objective
    };
  });

  return {
    ...rawSession,
    nodes,
    edges: generateEdgesBetweenNodes(nodes),
  };
}

export function buildMockDecisionHistory(
  session: BrainstormSession
): OrchestrationDecision[] {
  const nodeIds = session.nodes.map((node) => node.id);
  const decisions: Array<
    Omit<
      OrchestrationDecision,
      "scores" | "winningFactors" | "blockedCandidates" | "missingSignals"
    >
  > = [
    {
      nextHatId: "blue",
      objective: "task-definition",
      reason: "bootstrap-start;blue-leads-problem-framing",
      reasonCodes: ["bootstrap-start", "blue-leads-problem-framing"],
      explanation: "Blue starts the session by framing the design problem.",
      dependsOnNodeIds: [],
      candidateHatIds: ["blue"],
      candidateObjectives: ["task-definition"]
    },
    {
      nextHatId: "white",
      objective: "fact-finding",
      reason: "blue-scope-ready;need-grounding-facts",
      reasonCodes: ["blue-scope-ready", "need-grounding-facts", "assign-white"],
      explanation:
        "Blue scope is ready, so white should ground the discussion with facts and constraints.",
      dependsOnNodeIds: [nodeIds[0]!],
      candidateHatIds: ["white", "red"],
      candidateObjectives: ["fact-finding", "emotion-insight"]
    },
    {
      nextHatId: "red",
      objective: "emotion-insight",
      reason: "blue-scope-ready;need-emotion-signal",
      reasonCodes: ["blue-scope-ready", "need-emotion-signal", "assign-red"],
      explanation:
        "Blue scope is ready, so red should surface user emotions and hidden concerns.",
      dependsOnNodeIds: [nodeIds[0]!],
      candidateHatIds: ["red"],
      candidateObjectives: ["emotion-insight"]
    },
    {
      nextHatId: "yellow",
      objective: "value-opportunity",
      reason: "round-1-foundation-ready;need-value-opportunity",
      reasonCodes: ["round-1-foundation-ready", "need-value-opportunity", "assign-yellow"],
      explanation:
        "Round 1 foundation is complete, so yellow can identify the value opportunity.",
      dependsOnNodeIds: nodeIds.slice(0, 3),
      candidateHatIds: ["yellow", "black", "green"],
      candidateObjectives: [
        "value-opportunity",
        "risk-assessment",
        "idea-generation"
      ]
    },
    {
      nextHatId: "black",
      objective: "risk-assessment",
      reason: "round-1-foundation-ready;need-risk-assessment",
      reasonCodes: ["round-1-foundation-ready", "need-risk-assessment", "assign-black"],
      explanation:
        "Round 1 foundation is complete, so black can assess implementation and product risks.",
      dependsOnNodeIds: nodeIds.slice(0, 3),
      candidateHatIds: ["black", "green"],
      candidateObjectives: ["risk-assessment", "idea-generation"]
    },
    {
      nextHatId: "green",
      objective: "idea-generation",
      reason: "round-1-foundation-ready;need-idea-generation",
      reasonCodes: ["round-1-foundation-ready", "need-idea-generation", "assign-green"],
      explanation:
        "Round 1 foundation is complete, so green can open up the solution space.",
      dependsOnNodeIds: nodeIds.slice(0, 3),
      candidateHatIds: ["green"],
      candidateObjectives: ["idea-generation"]
    },
    {
      nextHatId: "blue",
      objective: "synthesis-summary",
      reason: "round-2-analysis-ready;blue-needs-synthesis-summary",
      reasonCodes: ["round-2-analysis-ready", "need-synthesis-summary", "assign-blue"],
      explanation: "Round 2 specialist outputs are ready, so blue can synthesize them.",
      dependsOnNodeIds: nodeIds.slice(3, 6),
      candidateHatIds: ["blue"],
      candidateObjectives: ["synthesis-summary"]
    },
    {
      nextHatId: "green",
      objective: "design-direction",
      reason:
        "blue-summary-ready;needs-actionable-direction;assign-green;deps-r3-blue-1,r2-green-3,r2-yellow-1",
      reasonCodes: ["blue-summary-ready", "needs-actionable-direction", "assign-green"],
      explanation:
        "Blue summary is ready, so green should turn it into an actionable direction.",
      dependsOnNodeIds: [nodeIds[6]!, nodeIds[5]!, nodeIds[3]!],
      candidateHatIds: ["green", "black", "yellow"],
      candidateObjectives: [
        "design-direction",
        "risk-prioritization",
        "value-prioritization"
      ]
    },
    {
      nextHatId: "black",
      objective: "risk-prioritization",
      reason:
        "blue-summary-ready;needs-risk-prioritization;assign-black;deps-r3-blue-1,r2-black-2",
      reasonCodes: ["blue-summary-ready", "needs-risk-prioritization", "assign-black"],
      explanation:
        "Blue summary is ready, so black should prioritize the most important risks.",
      dependsOnNodeIds: [nodeIds[6]!, nodeIds[4]!],
      candidateHatIds: ["black", "yellow"],
      candidateObjectives: ["risk-prioritization", "value-prioritization"]
    },
    {
      nextHatId: "yellow",
      objective: "value-prioritization",
      reason:
        "blue-summary-ready;needs-value-prioritization;assign-yellow;deps-r3-blue-1,r2-yellow-1",
      reasonCodes: ["blue-summary-ready", "needs-value-prioritization", "assign-yellow"],
      explanation:
        "Blue summary is ready, so yellow should prioritize the strongest value bets.",
      dependsOnNodeIds: [nodeIds[6]!, nodeIds[3]!],
      candidateHatIds: ["yellow"],
      candidateObjectives: ["value-prioritization"]
    },
    {
      nextHatId: "blue",
      objective: "prd-recommendation",
      reason:
        "round-3-convergence-ready;prd-recommendation;assign-blue;deps-r3-blue-1,r3-green-2,r3-black-3,r3-yellow-4",
      reasonCodes: ["round-3-convergence-ready", "needs-prd-recommendation", "assign-blue"],
      explanation:
        "All round 3 specialists are ready, so blue can merge them into the final PRD recommendation.",
      dependsOnNodeIds: nodeIds.slice(6, 10),
      candidateHatIds: ["blue"],
      candidateObjectives: ["prd-recommendation"]
    }
  ];

  return decisions.map((decision, index) => enrichMockDecision(decision, index));
}

export function buildMockActivityLog(
  session: BrainstormSession,
  decisions: OrchestrationDecision[]
): ActivityLogEntry[] {
  return decisions.flatMap((decision, index) => {
    const outputNode = session.nodes[index];
    const round = inferRoundFromObjective(decision.objective);
    const nodeKind = outputNode?.kind ?? inferNodeKindFromObjective(decision.objective);

    return [
      {
        id: `mock-decision-${index + 1}`,
        hatId: decision.nextHatId,
        kind: "decision",
        title: `Blue assigned ${decision.nextHatId}`,
        detail: decision.explanation,
        objective: decision.objective
      },
      {
        id: `mock-task-${index + 1}`,
        hatId: decision.nextHatId,
        kind: "task",
        title: `${decision.nextHatId} task started`,
        detail: decision.objective,
        objective: decision.objective
      },
      {
        id: `mock-state-running-${index + 1}`,
        hatId: decision.nextHatId,
        kind: "state",
        title: `${decision.nextHatId} running`,
        detail: `Round ${round}`,
        objective: decision.objective,
        status: "running"
      },
      {
        id: `mock-node-${index + 1}`,
        hatId: decision.nextHatId,
        kind: "node",
        title: outputNode?.title ?? decision.objective,
        detail: nodeKind,
        objective: decision.objective
      },
      {
        id: `mock-state-done-${index + 1}`,
        hatId: decision.nextHatId,
        kind: "state",
        title: `${decision.nextHatId} done`,
        detail: outputNode?.title ?? decision.objective,
        objective: decision.objective,
        status: "done"
      }
    ];
  });
}

function inferRoundFromObjective(
  objective: OrchestrationDecision["objective"]
): 1 | 2 | 3 {
  if (["task-definition", "fact-finding", "emotion-insight"].includes(objective)) {
    return 1;
  }

  if (["value-opportunity", "risk-assessment", "idea-generation"].includes(objective)) {
    return 2;
  }

  return 3;
}

function inferNodeKindFromObjective(
  objective: OrchestrationDecision["objective"]
): NodeKind {
  switch (objective) {
    case "task-definition":
      return "task";
    case "fact-finding":
      return "fact";
    case "emotion-insight":
      return "emotion";
    case "value-opportunity":
    case "value-prioritization":
      return "opportunity";
    case "risk-assessment":
    case "risk-prioritization":
      return "risk";
    case "idea-generation":
      return "idea";
    case "synthesis-summary":
      return "summary";
    case "design-direction":
      return "direction";
    case "prd-recommendation":
      return "recommendation";
  }
}

function enrichMockDecision(
  decision: OrchestrationDecision,
  index: number
): OrchestrationDecision {
  const blockedCandidates = buildMockBlockedCandidates(decision);
  const missingSignals = blockedCandidates.flatMap(
    (candidate) => candidate.missingSignals
  );

  return {
    ...decision,
    scores: decision.candidateObjectives.map((objective, candidateIndex) => ({
      hatId: decision.candidateHatIds[candidateIndex] ?? decision.nextHatId,
      objective,
      total: Number((0.84 - candidateIndex * 0.09).toFixed(2)),
      breakdown: {
        dependencyCompleteness: decision.dependsOnNodeIds.length === 0 ? 0.6 : 1,
        roundCoverage: inferRoundFromObjective(objective) / 3,
        objectivePriority: Number((1 - candidateIndex * 0.12).toFixed(2)),
        outputFreshness: decision.dependsOnNodeIds.length === 0 ? 0.5 : 0.68,
        hatDiversity: candidateIndex === 0 ? 1 : 0.72
      },
      winningFactors:
        candidateIndex === 0
          ? [
              "highest-priority-ready-candidate",
              "fresh-dependency-context"
            ]
          : ["alternative-ready-candidate"],
      explanation:
        candidateIndex === 0
          ? `${objective} scored higher because highest-priority-ready-candidate, fresh-dependency-context.`
          : `${objective} remains a valid alternative but ranked behind the winner.`,
      dependsOnNodeIds: decision.dependsOnNodeIds
    })),
    winningFactors:
      index === 0
        ? ["highest-priority-ready-candidate"]
        : ["highest-priority-ready-candidate", "fresh-dependency-context"],
    blockedCandidates,
    missingSignals
  };
}

function buildMockBlockedCandidates(
  decision: OrchestrationDecision
): OrchestrationDecision["blockedCandidates"] {
  switch (decision.objective) {
    case "task-definition":
      return [
        {
          hatId: "white",
          objective: "fact-finding",
          missingSignals: ["needs-blue-round-1"],
          explanation: "fact-finding is blocked until needs-blue-round-1."
        }
      ];
    case "design-direction":
      return [
        {
          hatId: "blue",
          objective: "prd-recommendation",
          missingSignals: [
            "needs-green-round-3",
            "needs-black-round-3",
            "needs-yellow-round-3"
          ],
          explanation:
            "prd-recommendation is blocked until needs-green-round-3, needs-black-round-3, needs-yellow-round-3."
        }
      ];
    case "risk-prioritization":
      return [
        {
          hatId: "blue",
          objective: "prd-recommendation",
          missingSignals: ["needs-green-round-3", "needs-yellow-round-3"],
          explanation:
            "prd-recommendation is blocked until needs-green-round-3, needs-yellow-round-3."
        }
      ];
    case "value-prioritization":
      return [
        {
          hatId: "blue",
          objective: "prd-recommendation",
          missingSignals: ["needs-green-round-3", "needs-black-round-3"],
          explanation:
            "prd-recommendation is blocked until needs-green-round-3, needs-black-round-3."
        }
      ];
    default:
      return [];
  }
}
