# 六帽多 Agent 画布式 Brainstorm MVP 实施计划

> **给执行型 Agent：** 必须使用 `superpowers:subagent-driven-development`（推荐）或 `superpowers:executing-plans` 来逐任务执行本计划。所有步骤均使用复选框 `- [ ]` 语法跟踪。

**目标：** 构建一个可运行的前端 MVP，模拟六顶思考帽多 Agent brainstorm 流程，并在无边画布上可视化结构化节点与逻辑连线。

**架构：** 使用 `React + TypeScript + Vite` 作为应用壳层，`React Flow` 负责无边画布与图关系渲染，`Zustand` 负责 session 与选中态管理。将 mock 六帽协作流程、节点转换、连线生成都放在独立的纯函数模块中，确保后续 V2 接入真实 LLM API 时只需替换生成层，不必重写 UI。

**技术栈：** React、TypeScript、Vite、React Flow、Tailwind CSS、Zustand、Vitest、Testing Library

---

## 文件结构

- `package.json`
  定义依赖、脚本与项目元信息，包含 Vite、React Flow、Tailwind、Zustand 与测试工具。
- `tsconfig.json`
  TypeScript 编译配置。
- `vite.config.ts`
  Vite 构建与测试配置。
- `index.html`
  Vite 入口页面。
- `src/main.tsx`
  React 启动入口与全局样式注入。
- `src/index.css`
  Tailwind 基础指令与全局设计 token。
- `src/App.tsx`
  页面总布局与应用壳层组合。
- `src/types/brainstorm.ts`
  核心类型定义：`CanvasNode`、`CanvasEdge`、`HatAgent`、`BrainstormSession` 等。
- `src/data/hats.ts`
  六帽角色静态配置，包括中英文名、颜色、描述。
- `src/lib/mockWorkflow.ts`
  核心业务函数：`runSixHatsWorkflow`、`generateMockHatOutput`、`convertAgentOutputToNodes`、`generateEdgesBetweenNodes`。
- `src/lib/layout.ts`
  节点自动布局逻辑，按轮次和帽子角色生成位置。
- `src/store/useBrainstormStore.ts`
  Zustand store，负责 session、当前轮次、选中节点、运行与重置动作。
- `src/components/layout/TopBar.tsx`
  顶部项目栏，包括标题、当前话题摘要、运行状态与全局操作。
- `src/components/layout/HatSidebar.tsx`
  左侧六帽角色栏，用于展示角色说明与颜色。
- `src/components/layout/TimelineBar.tsx`
  底部协作轮次时间轴。
- `src/components/layout/TopicComposer.tsx`
  位于界面下方、时间轴上方的话题输入区，用于用户发起 brainstorm。
- `src/components/panels/NodeDetailPanel.tsx`
  右侧节点详情面板。
- `src/components/canvas/CanvasNodeCard.tsx`
  React Flow 自定义节点卡片。
- `src/components/canvas/CanvasBoard.tsx`
  React Flow 容器、节点边数据转换与交互绑定。
- `src/components/canvas/edgeStyles.ts`
  连线关系样式映射，如支持、反驳、总结、转化。
- `src/components/ui/BriefComposer.tsx`
  问题输入区域与说明文案。
- `src/components/ui/EmptyState.tsx`
  首次进入时的空状态。
- `src/utils/session.ts`
  session id、时间格式化等辅助函数。
- `src/test/mockWorkflow.test.ts`
  工作流逻辑测试。
- `src/test/store.test.ts`
  Zustand store 状态流测试。
- `src/test/App.test.tsx`
  页面结构与交互冒烟测试。

## 产品假设

- 当前仓库是一个从零开始的前端项目，没有现成约束。
- MVP 以桌面端作品集展示为优先，同时保证窄屏下基本可用。
- mock 输出要尽量稳定、可重复，便于验证画布结构与 UI。
- 一个 session 只处理一个输入 brief，并生成一套节点图谱。
- MVP 暂不支持编辑、删除、合并节点，只支持查看与浏览。

## 数据模型约定

### `HatAgent`

```ts
export type HatId = "blue" | "white" | "red" | "yellow" | "black" | "green";

export interface HatAgent {
  id: HatId;
  name: string;
  color: string;
  bgColor: string;
  borderColor: string;
  description: string;
}
```

### `CanvasNode`

```ts
export type NodeKind =
  | "task"
  | "fact"
  | "emotion"
  | "opportunity"
  | "risk"
  | "idea"
  | "direction"
  | "summary"
  | "recommendation";

export interface CanvasNode {
  id: string;
  hatId: HatId;
  round: 1 | 2 | 3;
  kind: NodeKind;
  title: string;
  summary: string;
  content: string;
  sourceNodeIds: string[];
  tags: string[];
  priority?: "high" | "medium" | "low";
  position: { x: number; y: number };
}
```

### `CanvasEdge`

```ts
export type EdgeRelation =
  | "supports"
  | "extends"
  | "challenges"
  | "summarizes"
  | "transforms"
  | "highlights";

export interface CanvasEdge {
  id: string;
  source: string;
  target: string;
  relation: EdgeRelation;
  label: string;
}
```

### `BrainstormSession`

```ts
export interface BrainstormSession {
  id: string;
  brief: string;
  status: "idle" | "running" | "complete";
  currentRound: 0 | 1 | 2 | 3;
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  createdAt: string;
  completedAt?: string;
}
```

## 交互约定

- 用户可以在界面下方的主输入区输入一个设计问题或 brief。
- 顶部项目栏展示当前话题摘要、系统状态与全局操作，不作为唯一输入入口。
- 点击 `Run Workflow` 后，系统启动 mock 六帽流程。
- 底部时间轴按 Round 1、2、3 展示流程阶段。
- 中间画布按轮次和帽子颜色展示节点与连线。
- 点击任意节点后，右侧详情面板展示完整信息。
- 点击重置后清空当前 session，回到空状态。

## 任务 1：初始化应用壳层

**文件：**
- 创建：`package.json`
- 创建：`tsconfig.json`
- 创建：`vite.config.ts`
- 创建：`index.html`
- 创建：`src/main.tsx`
- 创建：`src/App.tsx`
- 创建：`src/index.css`

- [ ] **步骤 1：先写应用壳层的失败测试**

```tsx
import { render, screen } from "@testing-library/react";
import App from "../App";

it("renders the six hats brainstorm workspace shell", () => {
  render(<App />);
  expect(screen.getByText(/六帽协作系统/i)).toBeInTheDocument();
  expect(screen.getByText(/React Flow Canvas/i)).toBeInTheDocument();
});
```

- [ ] **步骤 2：运行测试，确认当前仓库尚未就绪**

运行：`npm test -- --runInBand`
预期：FAIL，因为依赖和源码文件尚未创建。

- [ ] **步骤 3：创建最小可运行的 Vite + React + Tailwind 壳层**

```tsx
// src/App.tsx
export default function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="flex min-h-screen flex-col">
        <header className="border-b border-slate-800 px-6 py-4">
          <h1 className="text-xl font-semibold">六帽协作系统</h1>
          <p className="mt-1 text-sm text-slate-400">
            React Flow Canvas MVP
          </p>
        </header>
        <main className="flex-1" />
      </div>
    </div>
  );
}
```

- [ ] **步骤 4：运行测试和构建**

运行：`npm test -- --runInBand`
预期：PASS

运行：`npm run build`
预期：PASS，并生成 `dist/`。

- [ ] **步骤 5：提交**

```bash
git add package.json tsconfig.json vite.config.ts index.html src/main.tsx src/App.tsx src/index.css src/test/App.test.tsx
git commit -m "feat: scaffold six hats brainstorm app shell"
```

## 任务 2：定义共享类型与六帽配置

**文件：**
- 创建：`src/types/brainstorm.ts`
- 创建：`src/data/hats.ts`
- 修改：`src/App.tsx`
- 测试：`src/test/mockWorkflow.test.ts`

- [ ] **步骤 1：先写帽子元数据测试**

```ts
import { HAT_AGENTS } from "../data/hats";

it("defines all six hat agents", () => {
  expect(HAT_AGENTS).toHaveLength(6);
  expect(HAT_AGENTS.map((hat) => hat.id)).toEqual([
    "blue",
    "white",
    "red",
    "yellow",
    "black",
    "green",
  ]);
});
```

- [ ] **步骤 2：运行测试**

运行：`npm test -- src/test/mockWorkflow.test.ts --runInBand`
预期：FAIL，因为角色配置文件不存在。

- [ ] **步骤 3：补充领域类型与六帽静态数据**

```ts
// src/data/hats.ts
import type { HatAgent } from "../types/brainstorm";

export const HAT_AGENTS: HatAgent[] = [
  { id: "blue", name: "Blue Hat", color: "#60a5fa", bgColor: "#0f172a", borderColor: "#3b82f6", description: "流程控制者" },
  { id: "white", name: "White Hat", color: "#e5e7eb", bgColor: "#111827", borderColor: "#cbd5e1", description: "事实分析者" },
  { id: "red", name: "Red Hat", color: "#f87171", bgColor: "#1f1115", borderColor: "#ef4444", description: "情绪洞察者" },
  { id: "yellow", name: "Yellow Hat", color: "#facc15", bgColor: "#221a05", borderColor: "#eab308", description: "价值发现者" },
  { id: "black", name: "Black Hat", color: "#94a3b8", bgColor: "#020617", borderColor: "#475569", description: "风险评估者" },
  { id: "green", name: "Green Hat", color: "#4ade80", bgColor: "#052e16", borderColor: "#22c55e", description: "创意生成者" },
];
```

- [ ] **步骤 4：重新运行测试**

运行：`npm test -- src/test/mockWorkflow.test.ts --runInBand`
预期：PASS

- [ ] **步骤 5：提交**

```bash
git add src/types/brainstorm.ts src/data/hats.ts src/test/mockWorkflow.test.ts
git commit -m "feat: add six hats domain model"
```

## 任务 3：实现 Mock 六帽工作流引擎

**文件：**
- 创建：`src/lib/mockWorkflow.ts`
- 创建：`src/lib/layout.ts`
- 修改：`src/types/brainstorm.ts`
- 测试：`src/test/mockWorkflow.test.ts`

- [ ] **步骤 1：先写核心工作流测试**

```ts
import { runSixHatsWorkflow } from "../lib/mockWorkflow";

it("creates a complete brainstorm session with nodes across three rounds", () => {
  const session = runSixHatsWorkflow("为 AI 设计助手设计首次上手体验");
  expect(session.nodes.length).toBeGreaterThan(0);
  expect(new Set(session.nodes.map((node) => node.round))).toEqual(new Set([1, 2, 3]));
  expect(session.edges.length).toBeGreaterThan(0);
  expect(session.status).toBe("complete");
});
```

- [ ] **步骤 2：运行测试**

运行：`npm test -- src/test/mockWorkflow.test.ts --runInBand`
预期：FAIL，因为工作流模块尚未实现。

- [ ] **步骤 3：实现稳定、可预测的 mock 生成逻辑**

```ts
// src/lib/mockWorkflow.ts
export function runSixHatsWorkflow(brief: string): BrainstormSession {
  const round1 = [
    generateMockHatOutput("blue", 1, []),
    generateMockHatOutput("white", 1, []),
    generateMockHatOutput("red", 1, []),
  ];

  const round1Nodes = convertAgentOutputToNodes(round1, 1, []);
  const round2 = [
    generateMockHatOutput("yellow", 2, round1Nodes),
    generateMockHatOutput("black", 2, round1Nodes),
    generateMockHatOutput("green", 2, round1Nodes),
  ];

  const round2Nodes = convertAgentOutputToNodes(round2, 2, round1Nodes);
  const context = [...round1Nodes, ...round2Nodes];
  const round3 = [
    generateMockHatOutput("blue", 3, context),
    generateMockHatOutput("green", 3, context),
    generateMockHatOutput("black", 3, context),
    generateMockHatOutput("yellow", 3, context),
    generateMockHatOutput("blue", 3, context),
  ];

  const round3Nodes = convertAgentOutputToNodes(round3, 3, context);
  const nodes = [...round1Nodes, ...round2Nodes, ...round3Nodes];

  return {
    id: crypto.randomUUID(),
    brief,
    status: "complete",
    currentRound: 3,
    nodes,
    edges: generateEdgesBetweenNodes(nodes),
    createdAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
  };
}
```

- [ ] **步骤 4：运行工作流测试**

运行：`npm test -- src/test/mockWorkflow.test.ts --runInBand`
预期：PASS

- [ ] **步骤 5：提交**

```bash
git add src/lib/mockWorkflow.ts src/lib/layout.ts src/types/brainstorm.ts src/test/mockWorkflow.test.ts
git commit -m "feat: implement mock six hats workflow engine"
```

## 任务 4：接入 Zustand 状态管理

**文件：**
- 创建：`src/store/useBrainstormStore.ts`
- 创建：`src/utils/session.ts`
- 测试：`src/test/store.test.ts`

- [ ] **步骤 1：先写 store 状态流测试**

```ts
import { useBrainstormStore } from "../store/useBrainstormStore";

it("runs a brainstorm session and stores the selected node id", () => {
  const store = useBrainstormStore.getState();
  store.runWorkflow("优化设计交付阶段的方案讨论");
  const firstNodeId = useBrainstormStore.getState().session?.nodes[0]?.id;
  expect(firstNodeId).toBeTruthy();
  useBrainstormStore.getState().selectNode(firstNodeId!);
  expect(useBrainstormStore.getState().selectedNodeId).toBe(firstNodeId);
});
```

- [ ] **步骤 2：运行测试**

运行：`npm test -- src/test/store.test.ts --runInBand`
预期：FAIL，因为 store 文件不存在。

- [ ] **步骤 3：实现 session store**

```ts
// src/store/useBrainstormStore.ts
export const useBrainstormStore = create<BrainstormState>((set) => ({
  session: null,
  selectedNodeId: null,
  runWorkflow: (brief) =>
    set({
      session: runSixHatsWorkflow(brief),
      selectedNodeId: null,
    }),
  selectNode: (nodeId) => set({ selectedNodeId: nodeId }),
  reset: () => set({ session: null, selectedNodeId: null }),
}));
```

- [ ] **步骤 4：重新运行测试**

运行：`npm test -- src/test/store.test.ts --runInBand`
预期：PASS

- [ ] **步骤 5：提交**

```bash
git add src/store/useBrainstormStore.ts src/utils/session.ts src/test/store.test.ts
git commit -m "feat: add brainstorm session state store"
```

## 任务 5：搭建主工作区布局

**文件：**
- 创建：`src/components/layout/TopBar.tsx`
- 创建：`src/components/layout/HatSidebar.tsx`
- 创建：`src/components/layout/TimelineBar.tsx`
- 创建：`src/components/layout/TopicComposer.tsx`
- 创建：`src/components/panels/NodeDetailPanel.tsx`
- 创建：`src/components/ui/BriefComposer.tsx`
- 创建：`src/components/ui/EmptyState.tsx`
- 修改：`src/App.tsx`
- 测试：`src/test/App.test.tsx`

- [ ] **步骤 1：先写主布局测试**

```tsx
it("renders the main workspace regions", () => {
  render(<App />);
  expect(screen.getByText(/Blue Hat/i)).toBeInTheDocument();
  expect(screen.getByText(/协作轮次/i)).toBeInTheDocument();
  expect(screen.getByText(/节点详情/i)).toBeInTheDocument();
});
```

- [ ] **步骤 2：运行测试**

运行：`npm test -- src/test/App.test.tsx --runInBand`
预期：FAIL，因为布局组件尚未补齐。

- [ ] **步骤 3：组合桌面优先的工作区布局**

```tsx
// src/App.tsx
export default function App() {
  return (
    <div className="grid min-h-screen grid-cols-[240px_minmax(0,1fr)_320px] grid-rows-[72px_minmax(0,1fr)_96px] bg-slate-950 text-slate-100">
      <TopBar />
      <HatSidebar />
      <CanvasBoard />
      <NodeDetailPanel />
      <TopicComposer />
      <TimelineBar />
    </div>
  );
}
```

- [ ] **步骤 4：重新运行页面测试**

运行：`npm test -- src/test/App.test.tsx --runInBand`
预期：PASS

- [ ] **步骤 5：提交**

```bash
git add src/App.tsx src/components/layout src/components/panels src/components/ui src/test/App.test.tsx
git commit -m "feat: build brainstorm workspace layout"
```

## 任务 6：接入 React Flow 无边画布

**文件：**
- 创建：`src/components/canvas/CanvasBoard.tsx`
- 创建：`src/components/canvas/CanvasNodeCard.tsx`
- 创建：`src/components/canvas/edgeStyles.ts`
- 修改：`src/App.tsx`
- 测试：`src/test/App.test.tsx`

- [ ] **步骤 1：先写画布渲染测试**

```tsx
it("shows generated node cards after running the workflow", async () => {
  render(<App />);
  await userEvent.type(screen.getByLabelText(/design brief/i), "优化设计评审协作");
  await userEvent.click(screen.getByRole("button", { name: /run workflow/i }));
  expect(await screen.findByText(/任务定义/i)).toBeInTheDocument();
});
```

- [ ] **步骤 2：运行测试**

运行：`npm test -- src/test/App.test.tsx --runInBand`
预期：FAIL，因为画布和 workflow 还未打通。

- [ ] **步骤 3：实现自定义节点卡片与连线映射**

```tsx
// src/components/canvas/CanvasBoard.tsx
const nodeTypes = {
  brainstorm: CanvasNodeCard,
};

export function CanvasBoard() {
  const session = useBrainstormStore((state) => state.session);
  const selectNode = useBrainstormStore((state) => state.selectNode);

  const nodes = useMemo(() => toFlowNodes(session?.nodes ?? []), [session]);
  const edges = useMemo(() => toFlowEdges(session?.edges ?? []), [session]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      fitView
      onNodeClick={(_, node) => selectNode(node.id)}
    >
      <Background gap={24} color="#1e293b" />
      <Controls />
      <MiniMap />
    </ReactFlow>
  );
}
```

- [ ] **步骤 4：运行完整测试**

运行：`npm test -- --runInBand`
预期：PASS

- [ ] **步骤 5：提交**

```bash
git add src/components/canvas src/test/App.test.tsx src/App.tsx
git commit -m "feat: visualize brainstorm graph with react flow"
```

## 任务 7：完善节点详情与轮次时间轴

**文件：**
- 修改：`src/components/panels/NodeDetailPanel.tsx`
- 修改：`src/components/layout/TimelineBar.tsx`
- 修改：`src/components/layout/TopBar.tsx`
- 修改：`src/index.css`
- 测试：`src/test/App.test.tsx`

- [ ] **步骤 1：先写节点详情交互测试**

```tsx
it("shows full node details when a node is selected", async () => {
  render(<App />);
  await userEvent.type(screen.getByLabelText(/design brief/i), "重构企业后台的新手引导");
  await userEvent.click(screen.getByRole("button", { name: /run workflow/i }));
  await userEvent.click(await screen.findByText(/任务定义/i));
  expect(await screen.findByText(/来源节点/i)).toBeInTheDocument();
  expect(screen.getByText(/所属轮次/i)).toBeInTheDocument();
});
```

- [ ] **步骤 2：运行测试**

运行：`npm test -- src/test/App.test.tsx --runInBand`
预期：FAIL，因为详情面板内容尚不完整。

- [ ] **步骤 3：补充完整元信息展示，并统一风格**

```tsx
// 右侧详情面板至少展示：
// - 完整正文
// - 所属帽子
// - 节点类型
// - 所属轮次
// - 来源节点
// - tags / priority
```

- [ ] **步骤 4：运行测试与构建**

运行：`npm test -- --runInBand`
预期：PASS

运行：`npm run build`
预期：PASS

- [ ] **步骤 5：提交**

```bash
git add src/components/panels/NodeDetailPanel.tsx src/components/layout/TimelineBar.tsx src/components/layout/TopBar.tsx src/index.css src/test/App.test.tsx
git commit -m "feat: polish details panel and collaboration timeline"
```

## 任务 8：最终验证与 README 交付

**文件：**
- 创建：`README.md`
- 修改：`package.json`

- [ ] **步骤 1：编写最小运行说明**

```md
# 六帽协作系统 MVP

## 脚本
- `npm install`
- `npm run dev`
- `npm test`
- `npm run build`
```

- [ ] **步骤 2：确保 package scripts 完整**

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **步骤 3：执行完整验证清单**

运行：`npm install`
预期：PASS

运行：`npm test -- --runInBand`
预期：PASS

运行：`npm run build`
预期：PASS

运行：`npm run dev`
预期：本地成功启动，并能看到六帽工作区页面。

- [ ] **步骤 4：视觉 QA 清单**

- 确认左侧栏出现六个帽子角色，且颜色区分明确。
- 确认节点颜色根据帽子角色变化。
- 确认连线可以表达逻辑关系。
- 确认点击节点后右侧详情能更新。
- 确认底部时间轴覆盖 Round 1、2、3。
- 确认首次进入时有清晰的空状态。

- [ ] **步骤 5：提交**

```bash
git add README.md package.json
git commit -m "docs: add mvp usage and verification notes"
```

## 交付说明

- MVP 阶段故意将六帽输出设计为稳定的 mock 数据，优先验证结构、状态流与交互体验。
- V2 接入真实 LLM API 时，应优先抽象 `generateMockHatOutput` 为异步 adapter，而不是推翻整个 workflow。
- V3 节点编辑能力建议在 `CanvasNode` 上扩展本地编辑元数据，而不是重做图模型。
- 实时协作应在 session 持久化、节点 identity 和冲突规则稳定后再进入。
