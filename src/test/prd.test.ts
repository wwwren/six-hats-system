import { describe, expect, it } from "vitest";

import { buildPrdMarkdown } from "../lib/prd";
import { runSixHatsWorkflow } from "../lib/mockWorkflow";

describe("buildPrdMarkdown", () => {
  it("creates a markdown prd from a completed brainstorm session", () => {
    const session = runSixHatsWorkflow("为 AI 设计助手设计首次上手体验");
    const markdown = buildPrdMarkdown(session);

    expect(markdown).toContain("# PRD：为 AI 设计助手设计首次上手体验");
    expect(markdown).toContain("## 项目背景");
    expect(markdown).toContain("## 核心设计方向");
    expect(markdown).toContain("## 最终建议");
  });
});
