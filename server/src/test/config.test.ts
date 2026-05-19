import { describe, expect, it } from "vitest";
import { resolveServerConfig } from "../config";

describe("resolveServerConfig", () => {
  it("reads qwen defaults when key exists", () => {
    const config = resolveServerConfig({
      DASHSCOPE_API_KEY: "test-key"
    });

    expect(config.port).toBe(8787);
    expect(config.model).toBe("qwen3.6-plus");
    expect(config.baseUrl).toBe(
      "https://dashscope.aliyuncs.com/compatible-mode/v1"
    );
  });

  it("throws when DASHSCOPE_API_KEY is missing", () => {
    expect(() => resolveServerConfig({})).toThrowError(
      "DASHSCOPE_API_KEY is required"
    );
  });

  it("prefers QWEN environment overrides for model settings", () => {
    const config = resolveServerConfig({
      DASHSCOPE_API_KEY: "test-key",
      QWEN_BASE_URL: "https://example.com/compatible-mode/v1",
      QWEN_MODEL: "qwen-max"
    });

    expect(config.baseUrl).toBe("https://example.com/compatible-mode/v1");
    expect(config.model).toBe("qwen-max");
  });

  it("throws when PORT is not a positive integer", () => {
    expect(() =>
      resolveServerConfig({
        DASHSCOPE_API_KEY: "test-key",
        PORT: "abc"
      })
    ).toThrowError("PORT must be a positive integer");

    expect(() =>
      resolveServerConfig({
        DASHSCOPE_API_KEY: "test-key",
        PORT: "-1"
      })
    ).toThrowError("PORT must be a positive integer");
  });

  it("falls back to defaults when QWEN overrides are empty strings", () => {
    const config = resolveServerConfig({
      DASHSCOPE_API_KEY: "test-key",
      QWEN_BASE_URL: "",
      QWEN_MODEL: ""
    });

    expect(config.baseUrl).toBe(
      "https://dashscope.aliyuncs.com/compatible-mode/v1"
    );
    expect(config.model).toBe("qwen3.6-plus");
  });
});
