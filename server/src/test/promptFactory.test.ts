import { describe, expect, it } from "vitest";

import type { CanvasNode } from "../types.js";
import { buildHatPrompt } from "../services/promptFactory.js";

describe("buildHatPrompt", () => {
  it("includes hat id in the system prompt", () => {
    const result = buildHatPrompt({
      brief: "测试 brief",
      hatId: "blue",
      round: 1,
      objective: "task-definition",
      contextNodes: []
    });

    expect(result.system).toContain("Blue Hat");
    expect(result.system).toContain("JSON");
  });

  it("includes brief, round, and context nodes in the user prompt", () => {
    const contextNodes: CanvasNode[] = [
      {
        id: "node-1",
        hatId: "white",
        round: 1,
        kind: "fact",
        title: "事实信息",
        summary: "这是摘要",
        content: "这是完整内容",
        sourceNodeIds: [],
        tags: ["context"],
        position: { x: 0, y: 0 }
      }
    ];

    const result = buildHatPrompt({
      brief: "分析这项任务",
      hatId: "green",
      round: 2,
      objective: "idea-generation",
      contextNodes
    });

    expect(result.user).toContain("分析这项任务");
    expect(result.user).toContain("2");
    expect(result.user).toContain("事实信息");
    expect(result.user).toContain("这是摘要");
  });

  it("uses objective-specific guidance for the final prd recommendation", () => {
    const result = buildHatPrompt({
      brief: "输出一份方案",
      hatId: "blue",
      round: 3,
      objective: "prd-recommendation",
      contextNodes: []
    });

    expect(result.system).toContain("PRD 风格");
    expect(result.system).toContain("背景与目标");
    expect(result.user).toContain("prd-recommendation");
  });
});
