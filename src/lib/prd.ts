import type { BrainstormSession, CanvasNode } from "../types/brainstorm";

export function buildPrdMarkdown(session: BrainstormSession): string {
  const recommendationNode = findLatestNodeByKind(session.nodes, "recommendation");
  const summaryNode = findLatestNodeByKind(session.nodes, "summary");
  const directionNode = findLatestNodeByKind(session.nodes, "direction");
  const factNodes = session.nodes.filter((node) => node.kind === "fact");
  const emotionNodes = session.nodes.filter((node) => node.kind === "emotion");
  const opportunityNodes = session.nodes.filter((node) => node.kind === "opportunity");
  const riskNodes = session.nodes.filter((node) => node.kind === "risk");

  const sections = [
    `# PRD：${session.brief}`,
    "",
    "## 项目背景",
    recommendationNode
      ? recommendationNode.summary
      : "基于六帽协作结果整理的设计方案文档。",
    "",
    "## 目标用户与情绪洞察",
    ...toBulletList(emotionNodes, "待补充目标用户情绪与体验洞察。"),
    "",
    "## 问题定义与事实输入",
    ...toBulletList(factNodes, "待补充客观事实和约束条件。"),
    "",
    "## 方案概述",
    summaryNode?.content ?? "待补充方案概述。",
    "",
    "## 核心设计方向",
    directionNode?.content ?? "待补充核心设计方向。",
    "",
    "## 价值机会",
    ...toBulletList(opportunityNodes, "待补充价值机会。"),
    "",
    "## 风险与待确认项",
    ...toBulletList(riskNodes, "待补充风险与待确认项。"),
    "",
    "## 最终建议",
    recommendationNode?.content ?? "待补充最终 PRD 建议。"
  ];

  return sections.join("\n");
}

export function downloadPrdMarkdown(session: BrainstormSession) {
  const markdown = buildPrdMarkdown(session);
  const blob = new Blob([markdown], {
    type: "text/markdown;charset=utf-8"
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  const fileSlug = session.brief
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  anchor.href = url;
  anchor.download = `${fileSlug || "six-hats-prd"}.md`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function findLatestNodeByKind(
  nodes: CanvasNode[],
  kind: CanvasNode["kind"]
): CanvasNode | undefined {
  return [...nodes].reverse().find((node) => node.kind === kind);
}

function toBulletList(nodes: CanvasNode[], fallback: string) {
  if (nodes.length === 0) {
    return [`- ${fallback}`];
  }

  return nodes.map((node) => `- ${node.title}：${node.summary}`);
}
