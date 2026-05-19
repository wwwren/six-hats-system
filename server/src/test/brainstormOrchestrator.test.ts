import { describe, expect, it } from "vitest";

import { createBrainstormOrchestrator } from "../services/brainstormOrchestrator.js";

describe("createBrainstormOrchestrator", () => {
  it("emits node and edge events in order", async () => {
    const events: string[] = [];
    const orchestrator = createBrainstormOrchestrator({
      model: "qwen3.6-plus",
      generateHatResponse: async ({ hatId, round }) => ({
        title: `${hatId}-${round}`,
        summary: "summary",
        content: "content",
        kind: round === 1 ? "task" : "idea",
        sourceHints: [],
        tags: ["test"]
      })
    });

    for await (const event of orchestrator.run("测试 brief")) {
      events.push(event.type);
    }

    expect(events[0]).toBe("session.started");
    expect(events).toContain("node.created");
    expect(events.at(-1)).toBe("session.completed");
  });
});
