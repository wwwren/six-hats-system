import { describe, expect, it } from "vitest";

import type { CanvasNode } from "../types.js";
import { buildHatPrompt } from "../services/promptFactory.js";

describe("buildHatPrompt", () => {
  it("includes hat id in the system prompt", () => {
    const result = buildHatPrompt({
      brief: "测试 brief",
      hatId: "blue",
      round: 1,
      contextNodes: []
    });

    expect(result.system).toContain("blue");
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
      contextNodes
    });

    expect(result.user).toContain("分析这项任务");
    expect(result.user).toContain("2");
    expect(result.user).toContain("事实信息");
    expect(result.user).toContain("这是摘要");
  });
});
