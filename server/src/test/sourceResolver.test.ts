import { describe, expect, it } from "vitest";

import { resolveSourceNodeIds } from "../services/sourceResolver.js";

describe("resolveSourceNodeIds", () => {
  it("maps source hints to matching node ids", () => {
    const result = resolveSourceNodeIds(
      [
        { id: "r1-blue-1", title: "任务定义" },
        { id: "r1-white-1", title: "事实信息" }
      ],
      ["任务", "事实"]
    );

    expect(result).toEqual(["r1-blue-1", "r1-white-1"]);
  });

  it("matches titles with case-insensitive includes", () => {
    const result = resolveSourceNodeIds(
      [
        { id: "r1-blue-1", title: "Task Overview" },
        { id: "r1-white-1", title: "FACT SHEET" }
      ],
      ["task", "fact"]
    );

    expect(result).toEqual(["r1-blue-1", "r1-white-1"]);
  });
});
