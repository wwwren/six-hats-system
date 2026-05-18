import { getNodePosition } from "./layout";
import type {
  BrainstormSession,
  CanvasEdge,
  CanvasNode,
  EdgeRelation,
  HatId,
  MockHatOutput,
  NodeKind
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
      title: "最终设计建议",
      summaryPrefix: "生成最终可交付的方向性建议。",
      contentPrefix: "蓝帽将关键事实、情绪、价值与风险整合成最终建议。",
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
    content: `${config.contentPrefix} 当前设计议题是“${brief}”。`,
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

function inferRelation(node: CanvasNode): EdgeRelation {
  if (node.kind === "risk") return "challenges";
  if (node.kind === "opportunity") return "highlights";
  if (node.kind === "summary") return "summarizes";
  if (node.kind === "recommendation") return "transforms";
  return "supports";
}

export function generateEdgesBetweenNodes(nodes: CanvasNode[]): CanvasEdge[] {
  const edges: CanvasEdge[] = [];

  nodes.forEach((node) => {
    node.sourceNodeIds.forEach((sourceId, index) => {
      edges.push({
        id: `${sourceId}-${node.id}-${index}`,
        source: sourceId,
        target: node.id,
        relation: inferRelation(node),
        label: inferRelation(node)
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

  const nodes = [...round1Nodes, ...round2Nodes, ...round3Nodes];

  return {
    id: crypto.randomUUID(),
    brief,
    status: "complete",
    currentRound: 3,
    nodes,
    edges: generateEdgesBetweenNodes(nodes),
    createdAt: new Date().toISOString(),
    completedAt: new Date().toISOString()
  };
}
