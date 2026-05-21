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

  const port = parsePort(env.PORT);

  return {
    apiKey,
    port,
    baseUrl: readOptionalOverride(env.QWEN_BASE_URL, DEFAULT_BASE_URL),
    model: readOptionalOverride(env.QWEN_MODEL, DEFAULT_MODEL)
  };
}

function parsePort(value?: string): number {
  if (value === undefined) {
    return DEFAULT_PORT;
  }

  if (!/^[1-9]\d*$/.test(value)) {
    throw new Error("PORT must be a positive integer");
  }

  return Number(value);
}

function readOptionalOverride(value: string | undefined, fallback: string): string {
  if (value === undefined || value.trim() === "") {
    return fallback;
  }

  return value;
}
