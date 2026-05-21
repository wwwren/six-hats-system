import { describe, expect, it } from "vitest";
import OpenAI from "openai";

import { createQwenClient } from "../services/qwenClient";

describe("createQwenClient", () => {
  it("creates an sdk client with the configured base url", () => {
    const client = createQwenClient({
      apiKey: "test-key",
      baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
      model: "qwen3.6-plus",
      port: 8787
    });

    expect(client).toBeInstanceOf(OpenAI);
    expect(client.apiKey).toBe("test-key");
    expect(client.baseURL).toBe(
      "https://dashscope.aliyuncs.com/compatible-mode/v1"
    );
  });
});
