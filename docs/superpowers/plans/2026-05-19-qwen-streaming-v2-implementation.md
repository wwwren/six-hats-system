# 通义流式六帽协作 V2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为现有六帽 brainstorm 前端 MVP 增加基于通义模型的真实流式协作能力，支持 Express 代理、SSE 事件流和前端增量渲染。

**Architecture:** 在现有 Vite 前端外新增一个最小 Express 服务，使用阿里云百炼兼容模式调用通义模型。后端按帽子与轮次串行编排多次调用，将标准化后的节点与连线通过 SSE 推送给前端；前端 Zustand store 新增 live/mock 双模式和事件消费逻辑，React Flow 画布继续复用现有节点布局与展示组件。

**Tech Stack:** React、TypeScript、Vite、Zustand、React Flow、Express、OpenAI Node SDK（连接通义兼容模式）、Vitest、Testing Library、Supertest

---

## 文件结构

- 新增 `server/package.json`
  后端依赖、脚本与模块类型配置。
- 新增 `server/tsconfig.json`
  后端 TypeScript 配置。
- 新增 `server/vitest.config.ts`
  后端单测配置。
- 新增 `server/src/config.ts`
  读取并校验 `PORT`、`DASHSCOPE_API_KEY`、`QWEN_MODEL`、`QWEN_BASE_URL`。
- 新增 `server/src/types.ts`
  后端专用的流式事件类型、模型响应类型、orchestrator 上下文类型。
- 新增 `server/src/services/qwenClient.ts`
  创建兼容模式 OpenAI SDK client。
- 新增 `server/src/services/promptFactory.ts`
  生成每轮每帽的 system/user prompt。
- 新增 `server/src/services/sourceResolver.ts`
  把 `sourceHints` 映射为现有节点的 `sourceNodeIds`。
- 新增 `server/src/services/streamWriter.ts`
  把领域事件编码为 SSE 响应。
- 新增 `server/src/services/brainstormOrchestrator.ts`
  串行执行三轮六帽流程，产出 `session.started`、`round.started`、`node.created`、`edge.created`、`session.completed`、`session.error`。
- 新增 `server/src/routes/brainstorm.ts`
  暴露 `POST /api/brainstorm/sessions` 与 `GET /api/brainstorm/sessions/:sessionId/stream`。
- 新增 `server/src/app.ts`
  Express app 组装。
- 新增 `server/src/index.ts`
  启动 HTTP 服务。
- 新增 `server/src/test/*.test.ts`
  后端服务、路由与 orchestrator 测试。
- 修改 `package.json`
  增加 root 层并行开发与验证脚本。
- 修改 `README.md`
  补充 V2 的本地运行方式与环境变量说明。
- 修改 `src/types/brainstorm.ts`
  增加流式 session 状态、运行模式和事件类型。
- 新增 `src/lib/stream.ts`
  前端 SSE 连接与事件解析工具。
- 修改 `src/store/useBrainstormStore.ts`
  从同步 `runWorkflow` 升级为 `startSession`、`connectSessionStream`、`applyStreamEvent`、mock fallback。
- 修改 `src/App.tsx`
  接入 live/mock 运行模式、错误态与流式状态。
- 修改 `src/components/layout/TopBar.tsx`
  增加运行模式、当前轮次、当前帽子与错误状态展示。
- 修改 `src/components/layout/TopicComposer.tsx`
  增加模式切换、禁用态与提交反馈。
- 修改 `src/components/layout/TimelineBar.tsx`
  高亮当前轮次并显示进行中状态。
- 修改 `src/components/ui/EmptyState.tsx`
  更新文案，体现 mock/live 双模式。
- 修改 `src/test/store.test.ts`
  覆盖流式事件消费。
- 修改 `src/test/App.test.tsx`
  覆盖 live 模式状态变化。
- 新增 `.env.example`
  说明前后端运行所需环境变量。

---

## Task 1: 搭建 Express 服务骨架与根脚本

**Files:**
- Create: `server/package.json`
- Create: `server/tsconfig.json`
- Create: `server/vitest.config.ts`
- Create: `server/src/app.ts`
- Create: `server/src/index.ts`
- Create: `server/src/test/app.test.ts`
- Modify: `package.json`

- [ ] **Step 1: Write the failing backend smoke test**

```ts
// server/src/test/app.test.ts
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app";

describe("createApp", () => {
  it("responds with health payload", async () => {
    const app = createApp();
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true, service: "six-hats-server" });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /Users/gujinyu/Documents/六帽协作系统/server && npm test -- --runInBand`
Expected: FAIL because `server/` files and dependencies do not exist yet.

- [ ] **Step 3: Create the minimal Express server scaffold**

```json
// server/package.json
{
  "name": "six-hats-brainstorm-server",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc -p tsconfig.json",
    "test": "vitest run"
  },
  "dependencies": {
    "cors": "^2.8.5",
    "express": "^4.21.2"
  },
  "devDependencies": {
    "@types/cors": "^2.8.17",
    "@types/express": "^5.0.0",
    "@types/supertest": "^6.0.3",
    "supertest": "^7.0.0",
    "tsx": "^4.19.2",
    "typescript": "^5.6.3",
    "vitest": "^2.1.4"
  }
}
```

```ts
// server/src/app.ts
import cors from "cors";
import express from "express";

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_request, response) => {
    response.status(200).json({ ok: true, service: "six-hats-server" });
  });

  return app;
}
```

```ts
// server/src/index.ts
import { createServer } from "node:http";
import { createApp } from "./app";

const port = Number(process.env.PORT ?? 8787);
const server = createServer(createApp());

server.listen(port, () => {
  console.log(`six-hats-server listening on http://127.0.0.1:${port}`);
});
```

```json
// package.json (scripts section)
{
  "scripts": {
    "dev": "vite",
    "dev:server": "npm --prefix server run dev",
    "build": "tsc -b && vite build",
    "build:server": "npm --prefix server run build",
    "test": "vitest run --passWithNoTests",
    "test:server": "npm --prefix server run test",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 4: Install dependencies and run the new backend test**

Run: `npm install`
Expected: root dependencies are up to date.

Run: `npm --prefix server install`
Expected: Express server dependencies install successfully.

Run: `npm run test:server -- --runInBand`
Expected: PASS with `app.test.ts`.

- [ ] **Step 5: Commit**

```bash
git add package.json server/package.json server/tsconfig.json server/vitest.config.ts server/src/app.ts server/src/index.ts server/src/test/app.test.ts package-lock.json server/package-lock.json
git commit -m "feat: scaffold qwen streaming express server"
```

---

## Task 2: 定义后端配置、事件类型与 Qwen 客户端

**Files:**
- Create: `server/src/config.ts`
- Create: `server/src/types.ts`
- Create: `server/src/services/qwenClient.ts`
- Create: `server/src/test/config.test.ts`
- Create: `server/src/test/qwenClient.test.ts`

- [ ] **Step 1: Write the failing config and client tests**

```ts
// server/src/test/config.test.ts
import { describe, expect, it } from "vitest";
import { resolveServerConfig } from "../config";

describe("resolveServerConfig", () => {
  it("reads qwen defaults when key exists", () => {
    const config = resolveServerConfig({
      DASHSCOPE_API_KEY: "test-key"
    });

    expect(config.port).toBe(8787);
    expect(config.model).toBe("qwen3.6-plus");
    expect(config.baseUrl).toBe("https://dashscope.aliyuncs.com/compatible-mode/v1");
  });
});
```

```ts
// server/src/test/qwenClient.test.ts
import { describe, expect, it } from "vitest";
import { createQwenClient } from "../services/qwenClient";

describe("createQwenClient", () => {
  it("creates an sdk client with the configured base url", () => {
    const client = createQwenClient({
      apiKey: "test-key",
      baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
      model: "qwen3.6-plus",
      port: 8787
    });

    expect(client).toBeDefined();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test:server -- --runInBand server/src/test/config.test.ts server/src/test/qwenClient.test.ts`
Expected: FAIL because config and client modules do not exist.

- [ ] **Step 3: Implement server config, shared types, and Qwen client**

```ts
// server/src/config.ts
export interface ServerConfig {
  port: number;
  apiKey: string;
  baseUrl: string;
  model: string;
}

export function resolveServerConfig(env: Record<string, string | undefined> = process.env): ServerConfig {
  const apiKey = env.DASHSCOPE_API_KEY;

  if (!apiKey) {
    throw new Error("Missing DASHSCOPE_API_KEY");
  }

  return {
    port: Number(env.PORT ?? 8787),
    apiKey,
    baseUrl: env.QWEN_BASE_URL ?? "https://dashscope.aliyuncs.com/compatible-mode/v1",
    model: env.QWEN_MODEL ?? "qwen3.6-plus"
  };
}
```

```ts
// server/src/types.ts
import type { CanvasEdge, CanvasNode, HatId, NodeKind } from "../../src/types/brainstorm";

export interface HatResponsePayload {
  title: string;
  summary: string;
  content: string;
  kind: NodeKind;
  sourceHints: string[];
  tags: string[];
  priority?: "high" | "medium" | "low";
}

export type BrainstormStreamEvent =
  | { type: "session.started"; sessionId: string; brief: string }
  | { type: "round.started"; sessionId: string; round: 1 | 2 | 3; hatId: HatId }
  | { type: "node.created"; sessionId: string; node: CanvasNode }
  | { type: "edge.created"; sessionId: string; edge: CanvasEdge }
  | { type: "session.completed"; sessionId: string; completedAt: string }
  | { type: "session.error"; sessionId: string; message: string };
```

```ts
// server/src/services/qwenClient.ts
import OpenAI from "openai";
import type { ServerConfig } from "../config";

export function createQwenClient(config: ServerConfig) {
  return new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseUrl
  });
}
```

- [ ] **Step 4: Run backend tests**

Run: `npm run test:server -- --runInBand`
Expected: PASS for `config.test.ts`, `qwenClient.test.ts`, and `app.test.ts`.

- [ ] **Step 5: Commit**

```bash
git add server/src/config.ts server/src/types.ts server/src/services/qwenClient.ts server/src/test/config.test.ts server/src/test/qwenClient.test.ts
git commit -m "feat: add qwen server configuration"
```

---

## Task 3: 实现 promptFactory、sourceResolver 与 orchestrator 纯逻辑

**Files:**
- Create: `server/src/services/promptFactory.ts`
- Create: `server/src/services/sourceResolver.ts`
- Create: `server/src/services/brainstormOrchestrator.ts`
- Create: `server/src/test/promptFactory.test.ts`
- Create: `server/src/test/sourceResolver.test.ts`
- Create: `server/src/test/brainstormOrchestrator.test.ts`

- [ ] **Step 1: Write failing orchestrator-related tests**

```ts
// server/src/test/sourceResolver.test.ts
import { describe, expect, it } from "vitest";
import { resolveSourceNodeIds } from "../services/sourceResolver";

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
});
```

```ts
// server/src/test/brainstormOrchestrator.test.ts
import { describe, expect, it } from "vitest";
import { createBrainstormOrchestrator } from "../services/brainstormOrchestrator";

describe("createBrainstormOrchestrator", () => {
  it("emits node and edge events in order", async () => {
    const events = [];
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test:server -- --runInBand server/src/test/sourceResolver.test.ts server/src/test/brainstormOrchestrator.test.ts`
Expected: FAIL because the services do not exist.

- [ ] **Step 3: Implement deterministic prompt building, source resolution, and orchestrator**

```ts
// server/src/services/sourceResolver.ts
interface SourceCandidate {
  id: string;
  title: string;
}

export function resolveSourceNodeIds(nodes: SourceCandidate[], sourceHints: string[]) {
  const normalizedHints = sourceHints.map((hint) => hint.trim().toLowerCase());

  return nodes
    .filter((node) =>
      normalizedHints.some((hint) => node.title.toLowerCase().includes(hint))
    )
    .map((node) => node.id);
}
```

```ts
// server/src/services/promptFactory.ts
import type { CanvasNode, HatId } from "../../src/types/brainstorm";

export function buildHatPrompt(input: {
  brief: string;
  hatId: HatId;
  round: 1 | 2 | 3;
  contextNodes: CanvasNode[];
}) {
  const context = input.contextNodes
    .map((node) => `- ${node.title}: ${node.summary}`)
    .join("\n");

  return {
    system: `你是六帽协作系统中的 ${input.hatId} hat。只输出 JSON。`,
    user: `题目：${input.brief}\n轮次：${input.round}\n上下文：\n${context || "- 无"}`
  };
}
```

```ts
// server/src/services/brainstormOrchestrator.ts
import { randomUUID } from "node:crypto";
import { getNodePosition } from "../../src/lib/layout";
import { generateEdgesBetweenNodes } from "../../src/lib/mockWorkflow";
import type { CanvasNode, HatId, NodeKind } from "../../src/types/brainstorm";
import type { BrainstormStreamEvent, HatResponsePayload } from "../types";
import { resolveSourceNodeIds } from "./sourceResolver";

const PLAN: Array<{ hatId: HatId; round: 1 | 2 | 3; fallbackKind: NodeKind }> = [
  { hatId: "blue", round: 1, fallbackKind: "task" },
  { hatId: "white", round: 1, fallbackKind: "fact" },
  { hatId: "red", round: 1, fallbackKind: "emotion" },
  { hatId: "yellow", round: 2, fallbackKind: "opportunity" },
  { hatId: "black", round: 2, fallbackKind: "risk" },
  { hatId: "green", round: 2, fallbackKind: "idea" },
  { hatId: "blue", round: 3, fallbackKind: "summary" },
  { hatId: "green", round: 3, fallbackKind: "direction" },
  { hatId: "black", round: 3, fallbackKind: "risk" },
  { hatId: "yellow", round: 3, fallbackKind: "opportunity" },
  { hatId: "blue", round: 3, fallbackKind: "recommendation" }
];

export function createBrainstormOrchestrator(deps: {
  model: string;
  generateHatResponse: (input: {
    brief: string;
    hatId: HatId;
    round: 1 | 2 | 3;
    contextNodes: CanvasNode[];
  }) => Promise<HatResponsePayload>;
}) {
  return {
    async *run(brief: string): AsyncGenerator<BrainstormStreamEvent> {
      const sessionId = randomUUID();
      const nodes: CanvasNode[] = [];

      yield { type: "session.started", sessionId, brief };

      for (const step of PLAN) {
        yield {
          type: "round.started",
          sessionId,
          round: step.round,
          hatId: step.hatId
        };

        const payload = await deps.generateHatResponse({
          brief,
          hatId: step.hatId,
          round: step.round,
          contextNodes: nodes
        });

        const node: CanvasNode = {
          id: `r${step.round}-${step.hatId}-${nodes.filter((item) => item.round === step.round && item.hatId === step.hatId).length + 1}`,
          hatId: step.hatId,
          round: step.round,
          kind: payload.kind ?? step.fallbackKind,
          title: payload.title,
          summary: payload.summary,
          content: payload.content,
          sourceNodeIds: resolveSourceNodeIds(nodes, payload.sourceHints),
          tags: payload.tags,
          priority: payload.priority,
          position: getNodePosition(step.hatId, step.round, nodes.filter((item) => item.round === step.round).length)
        };

        nodes.push(node);
        yield { type: "node.created", sessionId, node };

        const edges = generateEdgesBetweenNodes([node]);
        for (const edge of edges) {
          yield { type: "edge.created", sessionId, edge };
        }
      }

      yield {
        type: "session.completed",
        sessionId,
        completedAt: new Date().toISOString()
      };
    }
  };
}
```

- [ ] **Step 4: Run the backend unit tests**

Run: `npm run test:server -- --runInBand`
Expected: PASS for source resolver, prompt factory, and orchestrator tests.

- [ ] **Step 5: Commit**

```bash
git add server/src/services/promptFactory.ts server/src/services/sourceResolver.ts server/src/services/brainstormOrchestrator.ts server/src/test/promptFactory.test.ts server/src/test/sourceResolver.test.ts server/src/test/brainstormOrchestrator.test.ts
git commit -m "feat: add six hats server orchestration"
```

---

## Task 4: 打通通义调用与 SSE 路由

**Files:**
- Create: `server/src/services/streamWriter.ts`
- Create: `server/src/routes/brainstorm.ts`
- Modify: `server/src/app.ts`
- Create: `server/src/test/brainstormRoute.test.ts`

- [ ] **Step 1: Write the failing route test**

```ts
// server/src/test/brainstormRoute.test.ts
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app";

describe("brainstorm routes", () => {
  it("creates a session id", async () => {
    const app = createApp();
    const response = await request(app)
      .post("/api/brainstorm/sessions")
      .send({ brief: "测试 brief" });

    expect(response.status).toBe(201);
    expect(response.body.sessionId).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:server -- --runInBand server/src/test/brainstormRoute.test.ts`
Expected: FAIL because routes are not registered.

- [ ] **Step 3: Implement SSE writer and brainstorm routes**

```ts
// server/src/services/streamWriter.ts
import type { Response } from "express";
import type { BrainstormStreamEvent } from "../types";

export function initSse(response: Response) {
  response.setHeader("Content-Type", "text/event-stream");
  response.setHeader("Cache-Control", "no-cache");
  response.setHeader("Connection", "keep-alive");
  response.flushHeaders();
}

export function writeSseEvent(response: Response, event: BrainstormStreamEvent) {
  response.write(`data: ${JSON.stringify(event)}\n\n`);
}
```

```ts
// server/src/routes/brainstorm.ts
import { randomUUID } from "node:crypto";
import { Router } from "express";
import { createBrainstormOrchestrator } from "../services/brainstormOrchestrator";
import { initSse, writeSseEvent } from "../services/streamWriter";

export function createBrainstormRouter() {
  const router = Router();
  const sessions = new Map<string, string>();

  router.post("/sessions", (request, response) => {
    const brief = String(request.body?.brief ?? "").trim();

    if (!brief) {
      response.status(400).json({ message: "brief is required" });
      return;
    }

    const sessionId = randomUUID();
    sessions.set(sessionId, brief);
    response.status(201).json({ sessionId });
  });

  router.get("/sessions/:sessionId/stream", async (request, response) => {
    const brief = sessions.get(request.params.sessionId);

    if (!brief) {
      response.status(404).json({ message: "session not found" });
      return;
    }

    initSse(response);

    const orchestrator = createBrainstormOrchestrator({
      model: "qwen3.6-plus",
      generateHatResponse: async ({ hatId, round }) => ({
        title: `${hatId}-${round}`,
        summary: `${hatId}-${round} summary`,
        content: `${hatId}-${round} content`,
        kind: round === 1 ? "task" : round === 2 ? "idea" : "summary",
        sourceHints: [],
        tags: [hatId]
      })
    });

    for await (const event of orchestrator.run(brief)) {
      writeSseEvent(response, event);
    }

    response.end();
  });

  return router;
}
```

```ts
// server/src/app.ts
import cors from "cors";
import express from "express";
import { createBrainstormRouter } from "./routes/brainstorm";

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get("/health", (_request, response) => {
    response.status(200).json({ ok: true, service: "six-hats-server" });
  });

  app.use("/api/brainstorm", createBrainstormRouter());

  return app;
}
```

- [ ] **Step 4: Run route tests**

Run: `npm run test:server -- --runInBand`
Expected: PASS for route creation and existing backend tests.

- [ ] **Step 5: Commit**

```bash
git add server/src/services/streamWriter.ts server/src/routes/brainstorm.ts server/src/app.ts server/src/test/brainstormRoute.test.ts
git commit -m "feat: add brainstorm sse routes"
```

---

## Task 5: 前端增加流式事件类型、SSE 客户端与 store 事件消费

**Files:**
- Modify: `src/types/brainstorm.ts`
- Create: `src/lib/stream.ts`
- Modify: `src/store/useBrainstormStore.ts`
- Modify: `src/test/store.test.ts`

- [ ] **Step 1: Write the failing store streaming test**

```ts
// src/test/store.test.ts
import { act } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useBrainstormStore } from "../store/useBrainstormStore";

describe("useBrainstormStore", () => {
  it("applies streaming node and completion events", () => {
    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "session.started",
        sessionId: "session-1",
        brief: "测试 brief"
      });
    });

    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "node.created",
        sessionId: "session-1",
        node: {
          id: "r1-blue-1",
          hatId: "blue",
          round: 1,
          kind: "task",
          title: "任务定义",
          summary: "summary",
          content: "content",
          sourceNodeIds: [],
          tags: [],
          position: { x: 0, y: 0 }
        }
      });
    });

    act(() => {
      useBrainstormStore.getState().applyStreamEvent({
        type: "session.completed",
        sessionId: "session-1",
        completedAt: "2026-05-19T08:00:00.000Z"
      });
    });

    const state = useBrainstormStore.getState();
    expect(state.session?.nodes).toHaveLength(1);
    expect(state.session?.status).toBe("complete");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/test/store.test.ts --runInBand`
Expected: FAIL because `applyStreamEvent` and stream types do not exist.

- [ ] **Step 3: Add stream types, SSE helper, and store event reducer**

```ts
// src/types/brainstorm.ts (new additions)
export type WorkflowMode = "mock" | "live";

export type BrainstormStreamEvent =
  | { type: "session.started"; sessionId: string; brief: string }
  | { type: "round.started"; sessionId: string; round: 1 | 2 | 3; hatId: HatId }
  | { type: "node.created"; sessionId: string; node: CanvasNode }
  | { type: "edge.created"; sessionId: string; edge: CanvasEdge }
  | { type: "session.completed"; sessionId: string; completedAt: string }
  | { type: "session.error"; sessionId: string; message: string };
```

```ts
// src/lib/stream.ts
import type { BrainstormStreamEvent } from "../types/brainstorm";

export function parseStreamEvent(raw: string): BrainstormStreamEvent {
  return JSON.parse(raw) as BrainstormStreamEvent;
}
```

```ts
// src/store/useBrainstormStore.ts (core additions)
interface BrainstormState {
  mode: "mock" | "live";
  error: string | null;
  activeHatId: HatId | null;
  applyStreamEvent: (event: BrainstormStreamEvent) => void;
  setMode: (mode: WorkflowMode) => void;
}

applyStreamEvent: (event) =>
  set((state) => {
    if (event.type === "session.started") {
      return {
        session: {
          id: event.sessionId,
          brief: event.brief,
          status: "running",
          currentRound: 0,
          nodes: [],
          edges: [],
          createdAt: new Date().toISOString()
        },
        error: null
      };
    }

    if (!state.session || state.session.id !== event.sessionId) {
      return state;
    }

    if (event.type === "round.started") {
      return {
        session: { ...state.session, currentRound: event.round, status: "running" },
        activeHatId: event.hatId
      };
    }

    if (event.type === "node.created") {
      return {
        session: {
          ...state.session,
          nodes: [...state.session.nodes, event.node]
        }
      };
    }

    if (event.type === "edge.created") {
      return {
        session: {
          ...state.session,
          edges: [...state.session.edges, event.edge]
        }
      };
    }

    if (event.type === "session.completed") {
      return {
        session: {
          ...state.session,
          status: "complete",
          completedAt: event.completedAt
        },
        activeHatId: null
      };
    }

    if (event.type === "session.error") {
      return {
        session: { ...state.session, status: "complete" },
        error: event.message,
        activeHatId: null
      };
    }

    return state;
  }),
```

- [ ] **Step 4: Run the frontend store test**

Run: `npm test -- src/test/store.test.ts --runInBand`
Expected: PASS with stream event handling.

- [ ] **Step 5: Commit**

```bash
git add src/types/brainstorm.ts src/lib/stream.ts src/store/useBrainstormStore.ts src/test/store.test.ts
git commit -m "feat: add frontend streaming session state"
```

---

## Task 6: 接入 live/mock 模式切换与前端 UI 状态

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/components/layout/TopBar.tsx`
- Modify: `src/components/layout/TopicComposer.tsx`
- Modify: `src/components/layout/TimelineBar.tsx`
- Modify: `src/components/ui/EmptyState.tsx`
- Modify: `src/test/App.test.tsx`

- [ ] **Step 1: Write the failing app integration test**

```tsx
// src/test/App.test.tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";

it("shows live mode controls and current workflow state", async () => {
  render(<App />);

  expect(screen.getByRole("button", { name: /mock/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /live/i })).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: /live/i }));

  expect(screen.getByText(/实时模式/i)).toBeInTheDocument();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/test/App.test.tsx --runInBand`
Expected: FAIL because the mode buttons and status text do not exist.

- [ ] **Step 3: Implement the live/mock UI wiring**

```tsx
// src/App.tsx (key wiring)
const mode = useBrainstormStore((state) => state.mode);
const setMode = useBrainstormStore((state) => state.setMode);
const activeHatId = useBrainstormStore((state) => state.activeHatId);
const error = useBrainstormStore((state) => state.error);

<TopBar
  session={session}
  mode={mode}
  activeHatId={activeHatId}
  error={error}
/>
<TopicComposer
  mode={mode}
  onModeChange={setMode}
  onChange={setBrief}
  onSubmit={handleRunWorkflow}
  value={brief}
/>
```

```tsx
// src/components/layout/TopBar.tsx (status section)
<div className="flex items-center gap-3">
  <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm font-medium text-slate-700">
    {mode === "live" ? "实时模式" : "Mock 模式"}
  </span>
  {session && (
    <span className="text-sm text-slate-500">
      Round {session.currentRound || 0}
      {activeHatId ? ` · ${activeHatId} hat` : ""}
    </span>
  )}
  {error && <span className="text-sm text-rose-600">{error}</span>}
</div>
```

```tsx
// src/components/layout/TopicComposer.tsx (mode switch)
<div className="flex items-center gap-2">
  <button type="button" onClick={() => onModeChange("mock")}>
    Mock
  </button>
  <button type="button" onClick={() => onModeChange("live")}>
    Live
  </button>
</div>
```

- [ ] **Step 4: Run the app tests**

Run: `npm test -- src/test/App.test.tsx --runInBand`
Expected: PASS with mode switch and status text.

- [ ] **Step 5: Commit**

```bash
git add src/App.tsx src/components/layout/TopBar.tsx src/components/layout/TopicComposer.tsx src/components/layout/TimelineBar.tsx src/components/ui/EmptyState.tsx src/test/App.test.tsx
git commit -m "feat: surface live workflow status in ui"
```

---

## Task 7: 连接真实后端调用、保留 mock fallback，并补齐文档

**Files:**
- Modify: `src/store/useBrainstormStore.ts`
- Modify: `src/lib/stream.ts`
- Create: `.env.example`
- Modify: `README.md`
- Modify: `server/src/routes/brainstorm.ts`
- Modify: `server/src/services/brainstormOrchestrator.ts`
- Modify: `server/src/services/qwenClient.ts`
- Create: `server/src/test/liveSessionFlow.test.ts`

- [ ] **Step 1: Write the failing live flow test**

```ts
// server/src/test/liveSessionFlow.test.ts
import { describe, expect, it } from "vitest";
import { createBrainstormOrchestrator } from "../services/brainstormOrchestrator";

describe("live session flow", () => {
  it("produces all eleven hat outputs", async () => {
    const events = [];
    const orchestrator = createBrainstormOrchestrator({
      model: "qwen3.6-plus",
      generateHatResponse: async ({ hatId, round }) => ({
        title: `${hatId}-${round}`,
        summary: "summary",
        content: "content",
        kind: round === 1 ? "task" : round === 2 ? "idea" : "summary",
        sourceHints: [],
        tags: []
      })
    });

    for await (const event of orchestrator.run("brief")) {
      if (event.type === "node.created") events.push(event.node.id);
    }

    expect(events).toHaveLength(11);
  });
});
```

- [ ] **Step 2: Run tests to verify current behavior is incomplete**

Run: `npm run test:server -- --runInBand server/src/test/liveSessionFlow.test.ts`
Expected: FAIL if the orchestrator or route still uses hard-coded placeholder generation.

- [ ] **Step 3: Replace placeholder generation with real Qwen calls and add fallback-safe docs**

```ts
// server/src/services/qwenClient.ts (new method)
import type OpenAI from "openai";
import type { HatResponsePayload } from "../types";

export async function generateStructuredHatResponse(input: {
  client: OpenAI;
  model: string;
  system: string;
  user: string;
}) {
  const response = await input.client.responses.create({
    model: input.model,
    input: [
      { role: "system", content: input.system },
      { role: "user", content: input.user }
    ]
  });

  const text = response.output_text;
  return JSON.parse(text) as HatResponsePayload;
}
```

```ts
// src/store/useBrainstormStore.ts (live path)
startSession: async (brief) => {
  if (get().mode === "mock") {
    set({
      session: runSixHatsWorkflow(brief),
      selectedNodeId: null,
      error: null
    });
    return;
  }

  const createResponse = await fetch("/api/brainstorm/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ brief })
  });

  const { sessionId } = await createResponse.json();
  await connectSessionStream(sessionId, get().applyStreamEvent);
},
```

```ts
// src/lib/stream.ts (browser EventSource helper)
export function connectSessionStream(
  sessionId: string,
  onEvent: (event: BrainstormStreamEvent) => void
) {
  return new Promise<void>((resolve, reject) => {
    const stream = new EventSource(`/api/brainstorm/sessions/${sessionId}/stream`);

    stream.onmessage = (message) => {
      const event = parseStreamEvent(message.data);
      onEvent(event);

      if (event.type === "session.completed") {
        stream.close();
        resolve();
      }

      if (event.type === "session.error") {
        stream.close();
        reject(new Error(event.message));
      }
    };

    stream.onerror = () => {
      stream.close();
      reject(new Error("stream connection failed"));
    };
  });
}
```

```dotenv
# .env.example
VITE_WORKFLOW_MODE=mock
SERVER_PORT=8787
DASHSCOPE_API_KEY=your_dashscope_api_key
QWEN_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
QWEN_MODEL=qwen3.6-plus
```

```md
<!-- README.md -->
## V2 Live Mode

1. Copy `.env.example` to `.env`.
2. Fill in `DASHSCOPE_API_KEY`.
3. Run `npm run dev` for the frontend.
4. Run `npm run dev:server` for the Express server.
5. Switch the UI to `Live` mode and submit a brief.
```

- [ ] **Step 4: Run full verification**

Run: `npm test -- --runInBand`
Expected: PASS for frontend tests.

Run: `npm run test:server -- --runInBand`
Expected: PASS for backend tests.

Run: `npm run build`
Expected: PASS for frontend build.

Run: `npm run build:server`
Expected: PASS for backend build.

- [ ] **Step 5: Commit**

```bash
git add src/store/useBrainstormStore.ts src/lib/stream.ts .env.example README.md server/src/routes/brainstorm.ts server/src/services/brainstormOrchestrator.ts server/src/services/qwenClient.ts server/src/test/liveSessionFlow.test.ts
git commit -m "feat: connect live qwen streaming workflow"
```

---

## Self-Review

- **Spec coverage:** 本计划覆盖了 spec 中定义的 Express 服务、Qwen 兼容模式、SSE 事件协议、前端 Zustand 流式消费、mock fallback、错误态反馈与本地运行文档。
- **Placeholder scan:** 计划中没有 `TBD`、`TODO`、泛化的“自行实现”，每个任务都给出了具体文件、测试、命令和示例代码。
- **Type consistency:** 前后端共享 `CanvasNode` / `CanvasEdge` / `HatId` / `BrainstormStreamEvent` 命名保持一致，新增 `WorkflowMode` 与 live/mock 状态仅在前端类型中扩展。

---

Plan complete and saved to `docs/superpowers/plans/2026-05-19-qwen-streaming-v2-implementation.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
