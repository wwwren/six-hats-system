const DEFAULT_PORT = 8787;
const DEFAULT_BASE_URL =
  "https://dashscope.aliyuncs.com/compatible-mode/v1";
const DEFAULT_MODEL = "qwen3.6-plus";

export interface ServerConfig {
  apiKey: string;
  port: number;
  baseUrl: string;
  model: string;
}

export function resolveServerConfig(
  env: NodeJS.ProcessEnv = process.env
): ServerConfig {
  const apiKey = env.DASHSCOPE_API_KEY;

  if (!apiKey) {
    throw new Error("DASHSCOPE_API_KEY is required");
  }

  return {
    apiKey,
    port: Number(env.PORT ?? DEFAULT_PORT),
    baseUrl: env.DASHSCOPE_BASE_URL ?? DEFAULT_BASE_URL,
    model: env.DASHSCOPE_MODEL ?? DEFAULT_MODEL
  };
}
