import { describe, expect, it, vi } from "vitest";

import { createQwenHatResponseGenerator } from "../services/qwenHatResponse.js";

describe("createQwenHatResponseGenerator", () => {
  it("parses a structured qwen json payload", async () => {
    const create = vi.fn().mockResolvedValue({
      output_text: JSON.stringify({
        title: "价值机会",
        summary: "梳理最值得放大的价值点",
        content: "用户更关心结果是否可信和下一步能不能立刻行动。",
        kind: "opportunity",
        sourceHints: ["事实节点", "情绪节点"],
        tags: ["value", "trust"],
        priority: "high"
      })
    });

    const generateHatResponse = createQwenHatResponseGenerator({
      client: {
        responses: {
          create
        }
      } as never,
      model: "qwen-test"
    });

    const payload = await generateHatResponse({
      brief: "为健康助手设计结果解释体验",
      hatId: "yellow",
      round: 2,
      objective: "value-opportunity",
      contextNodes: [
        {
          id: "node-1",
          hatId: "white",
          title: "事实节点",
          summary: "用户需要快速理解结论"
        },
        {
          id: "node-2",
          hatId: "red",
          title: "情绪节点",
          summary: "用户对结论存在焦虑"
        }
      ]
    });

    expect(payload).toEqual({
      title: "价值机会",
      summary: "梳理最值得放大的价值点",
      content: "用户更关心结果是否可信和下一步能不能立刻行动。",
      kind: "opportunity",
      sourceHints: ["事实节点", "情绪节点"],
      tags: ["value", "trust"],
      priority: "high"
    });
    expect(create).toHaveBeenCalledOnce();
  });

  it("falls back to the hat default kind when qwen returns an invalid kind", async () => {
    const generateHatResponse = createQwenHatResponseGenerator({
      client: {
        responses: {
          create: vi.fn().mockResolvedValue({
            output_text: JSON.stringify({
              title: "最终建议",
              summary: "给出收敛建议",
              content: "先给结论，再给依据，最后给行动入口。",
              kind: "unknown",
              sourceHints: [],
              tags: ["summary"],
              priority: "medium"
            })
          })
        }
      } as never,
      model: "qwen-test"
    });

    const payload = await generateHatResponse({
      brief: "测试",
      hatId: "blue",
      round: 3,
      objective: "prd-recommendation",
      contextNodes: []
    });

    expect(payload.kind).toBe("recommendation");
  });
});
