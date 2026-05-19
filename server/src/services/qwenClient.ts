import OpenAI from "openai";

import type { ServerConfig } from "../config.js";

export function createQwenClient(config: ServerConfig) {
  return new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseUrl
  });
}
