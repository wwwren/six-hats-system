import type { CanvasNode, HatId } from "../types.js";

interface BuildHatPromptInput {
  brief: string;
  hatId: HatId;
  round: 1 | 2 | 3;
  contextNodes: CanvasNode[];
}

interface HatPrompt {
  system: string;
  user: string;
}

export function buildHatPrompt({
  brief,
  hatId,
  round,
  contextNodes
}: BuildHatPromptInput): HatPrompt {
  const contextSummary =
    contextNodes.length === 0
      ? "无上下文节点"
      : contextNodes
          .map(
            (node, index) =>
              `${index + 1}. [${node.hatId}] ${node.title} - ${node.summary}`
          )
          .join("\n");

  return {
    system: `你是六帽协作系统中的 ${hatId} hat，只输出 JSON。`,
    user: `题目：${brief}
轮次：${round}
上下文摘要：
${contextSummary}`
  };
}
