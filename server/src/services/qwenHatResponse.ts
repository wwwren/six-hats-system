import OpenAI from "openai";

import type {
  CanvasNode,
  HatId,
  HatObjective,
  HatResponsePayload
} from "../types.js";

import { buildHatPrompt } from "./promptFactory.js";

interface CreateQwenHatResponseGeneratorInput {
  client: OpenAI;
  model: string;
}

interface GenerateHatResponseInput {
  brief: string;
  hatId: HatId;
  round: 1 | 2 | 3;
  objective: HatObjective;
  contextNodes: CanvasNode[];
}

const DEFAULT_KIND_BY_OBJECTIVE: Record<HatObjective, HatResponsePayload["kind"]> = {
  "task-definition": "task",
  "fact-finding": "fact",
  "emotion-insight": "emotion",
  "value-opportunity": "opportunity",
  "risk-assessment": "risk",
  "idea-generation": "idea",
  "synthesis-summary": "summary",
  "design-direction": "direction",
  "risk-prioritization": "risk",
  "value-prioritization": "opportunity",
  "prd-recommendation": "recommendation"
};

const ALLOWED_KINDS = new Set<HatResponsePayload["kind"]>([
  "task",
  "fact",
  "emotion",
  "opportunity",
  "risk",
  "idea",
  "direction",
  "summary",
  "recommendation"
]);

const ALLOWED_PRIORITIES = new Set<NonNullable<HatResponsePayload["priority"]>>([
  "high",
  "medium",
  "low"
]);

export function createQwenHatResponseGenerator({
  client,
  model
}: CreateQwenHatResponseGeneratorInput) {
  return async function generateHatResponse({
    brief,
    hatId,
    round,
    objective,
    contextNodes
  }: GenerateHatResponseInput): Promise<HatResponsePayload> {
    const prompt = buildHatPrompt({
      brief,
      hatId,
      round,
      objective,
      contextNodes
    });

    const response = await client.responses.create({
      model,
      input: [
        {
          role: "system",
          content: prompt.system
        },
        {
          role: "user",
          content: prompt.user
        }
      ]
    });

    const rawText = extractResponseText(response);
    const payload = parseHatResponsePayload(rawText, objective);

    return {
      title: payload.title,
      summary: payload.summary,
      content: payload.content,
      kind: payload.kind ?? DEFAULT_KIND_BY_OBJECTIVE[objective],
      sourceHints: payload.sourceHints,
      tags: payload.tags,
      priority: payload.priority
    };
  };
}

function extractResponseText(response: { output_text?: string | null }): string {
  const text = response.output_text?.trim();

  if (!text) {
    throw new Error("Qwen 返回了空响应");
  }

  return text;
}

function parseHatResponsePayload(
  rawText: string,
  objective: HatObjective
): HatResponsePayload {
  const normalized = sanitizeJsonPayload(rawText);
  const parsed = JSON.parse(normalized) as Partial<HatResponsePayload>;

  if (
    typeof parsed.title !== "string" ||
    typeof parsed.summary !== "string" ||
    typeof parsed.content !== "string"
  ) {
    throw new Error(`Qwen ${objective} 响应缺少必填文本字段`);
  }

  return {
    title: parsed.title,
    summary: parsed.summary,
    content: parsed.content,
    kind: normalizeKind(parsed.kind, objective),
    sourceHints: normalizeStringArray(parsed.sourceHints),
    tags: normalizeStringArray(parsed.tags),
    priority: normalizePriority(parsed.priority)
  };
}

function sanitizeJsonPayload(rawText: string): string {
  const fenced = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);

  if (fenced?.[1]) {
    return fenced[1].trim();
  }

  const firstBrace = rawText.indexOf("{");
  const lastBrace = rawText.lastIndexOf("}");

  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return rawText.slice(firstBrace, lastBrace + 1);
  }

  return rawText.trim();
}

function normalizeKind(
  kind: HatResponsePayload["kind"] | undefined,
  objective: HatObjective
): HatResponsePayload["kind"] {
  if (kind && ALLOWED_KINDS.has(kind)) {
    return kind;
  }

  return DEFAULT_KIND_BY_OBJECTIVE[objective];
}

function normalizePriority(
  priority: HatResponsePayload["priority"] | undefined
): HatResponsePayload["priority"] | undefined {
  if (priority && ALLOWED_PRIORITIES.has(priority)) {
    return priority;
  }

  return undefined;
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is string => typeof item === "string");
}
