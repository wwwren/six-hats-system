import type {
  CanvasEdge,
  CanvasNode,
  HatId,
  OrchestrationDecision,
  WorkItemStatus
} from "../types/brainstorm";

const NODE_KIND_LABELS: Record<CanvasNode["kind"], string> = {
  task: "任务",
  fact: "事实",
  emotion: "情绪洞察",
  opportunity: "机会",
  risk: "风险",
  idea: "创意",
  summary: "总结",
  direction: "方向",
  recommendation: "建议",
  "open-question": "待确认问题",
  decision: "决策",
  requirement: "需求",
  hypothesis: "假设"
};

const WORK_ITEM_STATUS_LABELS: Record<WorkItemStatus, string> = {
  proposed: "已提出",
  challenged: "已质疑",
  supported: "已补证据",
  prioritized: "已排序",
  resolved: "已收敛"
};

const RELATION_LABELS: Record<CanvasEdge["relation"], string> = {
  supports: "提供支撑",
  extends: "延展想法",
  challenges: "提出质疑",
  summarizes: "归纳总结",
  transforms: "转化输出",
  highlights: "突出价值",
  "asks-for-evidence": "请求补证据",
  reframes: "重新框定",
  blocks: "形成阻塞",
  prioritizes: "优先排序",
  resolves: "收敛解决"
};

const OBJECTIVE_LABELS: Record<OrchestrationDecision["objective"], string> = {
  "task-definition": "任务定义",
  "fact-finding": "事实搜集",
  "emotion-insight": "情绪洞察",
  "value-opportunity": "价值机会",
  "risk-assessment": "风险评估",
  "idea-generation": "创意发散",
  "synthesis-summary": "阶段总结",
  "design-direction": "设计方向",
  "risk-prioritization": "风险排序",
  "value-prioritization": "价值排序",
  "prd-recommendation": "PRD 最终建议"
};

export function getNodeKindLabel(kind: CanvasNode["kind"]): string {
  return NODE_KIND_LABELS[kind] ?? kind;
}

export function getWorkItemStatusLabel(
  status?: CanvasNode["workItemStatus"]
): string | null {
  return status ? WORK_ITEM_STATUS_LABELS[status] : null;
}

export function getRelationLabel(relation: CanvasEdge["relation"]): string {
  return RELATION_LABELS[relation] ?? relation;
}

export function getObjectiveLabel(
  objective?: CanvasNode["createdFromDecisionObjective"]
): string {
  if (!objective) {
    return "未记录";
  }

  return OBJECTIVE_LABELS[objective as OrchestrationDecision["objective"]] ?? objective;
}

export function getHatLabel(hatId: HatId): string {
  switch (hatId) {
    case "blue":
      return "Blue Hat";
    case "white":
      return "White Hat";
    case "red":
      return "Red Hat";
    case "yellow":
      return "Yellow Hat";
    case "black":
      return "Black Hat";
    case "green":
      return "Green Hat";
  }
}

export function getMissingSignalLabel(signal: string): string {
  const match = signal.match(/^needs-([a-z]+)-round-(\d)$/);

  if (!match) {
    return signal;
  }

  const [, hatId, round] = match;

  return `${getHatLabel(hatId as HatId)} · Round ${round}`;
}
