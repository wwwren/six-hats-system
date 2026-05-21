import type { CanvasNode, HatId, HatObjective } from "../types.js";
import { HAT_TEMPLATES } from "./hatPrompts/index.js";
interface BuildHatPromptInput {
  brief: string;
  hatId: HatId;
  round: 1 | 2 | 3;
  objective: HatObjective;
  contextNodes: CanvasNode[];
}

interface HatPrompt {
  system: string;
  user: string;
}

const JSON_OUTPUT_CONTRACT = `你的输出会被直接解析为 JSON 并渲染到前端画布，所以不要输出任何解释、前缀、Markdown 或代码块。
你必须只返回一个合法 JSON 对象，字段必须完整：
{
  "title": "字符串",
  "summary": "字符串",
  "content": "字符串",
  "kind": "task | fact | emotion | opportunity | risk | idea | direction | summary | recommendation",
  "sourceHints": ["字符串"],
  "tags": ["字符串"],
  "priority": "high | medium | low"
}
sourceHints 应尽量引用上下文中已有节点标题，tags 保持 2-4 个。`;

const OBJECTIVE_GUIDANCE: Record<
  HatObjective,
  {
    goal: string;
    outputHint: string;
    targetKind: string;
  }
> = {
  "task-definition": {
    goal: "把题目定义成可协作推进的问题框架。",
    outputHint: "给出问题边界、目标用户、成功标准。",
    targetKind: "task"
  },
  "fact-finding": {
    goal: "提炼当前设计题目的客观背景与限制。",
    outputHint: "列出事实、约束、前提与待确认项。",
    targetKind: "fact"
  },
  "emotion-insight": {
    goal: "识别用户情绪与隐性诉求。",
    outputHint: "写出焦虑、期待、信任或顾虑来源。",
    targetKind: "emotion"
  },
  "value-opportunity": {
    goal: "从前序输入中找出价值空间。",
    outputHint: "说明用户和业务分别能得到什么收益。",
    targetKind: "opportunity"
  },
  "risk-assessment": {
    goal: "识别关键风险与限制条件。",
    outputHint: "指出失败模式、误导点或实现边界。",
    targetKind: "risk"
  },
  "idea-generation": {
    goal: "提出更丰富的设计创意与交互机会。",
    outputHint: "给出界面、结构或流程层面的方向。",
    targetKind: "idea"
  },
  "synthesis-summary": {
    goal: "整合前两轮节点，形成结构化结论。",
    outputHint: "把主要发现归纳成几条设计判断。",
    targetKind: "summary"
  },
  "design-direction": {
    goal: "提出可落地的设计方向。",
    outputHint: "把创意转成界面结构、模块或交互流程。",
    targetKind: "direction"
  },
  "risk-prioritization": {
    goal: "指出最需要优先规避的风险。",
    outputHint: "只保留最关键、最影响落地的风险点。",
    targetKind: "risk"
  },
  "value-prioritization": {
    goal: "指出最值得优先推进的价值点。",
    outputHint: "只保留最关键、最有收益的机会点。",
    targetKind: "opportunity"
  },
  "prd-recommendation": {
    goal: "输出一份 PRD 风格的设计方案。",
    outputHint:
      "content 必须使用 Markdown，至少包含：背景与目标、目标用户、问题定义、方案概述、核心流程、功能范围、信息架构、风险与待确认项。",
    targetKind: "recommendation"
  }
};

export function buildHatPrompt({
  brief,
  hatId,
  round,
  objective,
  contextNodes
}: BuildHatPromptInput): HatPrompt {
  const template = HAT_TEMPLATES[hatId];
  const objectiveConfig = OBJECTIVE_GUIDANCE[objective];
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
    system: `${template.persona}
当前任务目标：${objectiveConfig.goal}
本次目标节点类型应优先贴近：${objectiveConfig.targetKind}

关注点：
${template.focus.map((item) => `- ${item}`).join("\n")}

输出要求：
${template.outputGuidance.map((item) => `- ${item}`).join("\n")}
- ${objectiveConfig.outputHint}

${JSON_OUTPUT_CONTRACT}`,
    user: `题目：${brief}
轮次：${round}
当前 objective：${objective}
上下文摘要：
${contextSummary}`
  };
}
