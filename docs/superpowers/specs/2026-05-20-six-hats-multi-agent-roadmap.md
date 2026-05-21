# 六帽协作系统多 Agent 演进技术 Roadmap

**日期：** 2026-05-20  
**状态：** 草案  
**适用范围：** 当前 `React + Vite + Zustand + React Flow + Express + Qwen` 项目  
**目标：** 将现有“六帽多角色编排式系统”逐步演进为更接近真实多 Agent 的协作系统

---

## 1. 当前系统定位

当前版本已经具备以下能力：

- 六顶帽子具备独立角色模板
- 后端按固定轮次进行多步编排
- 通义模型可流式产出节点与连线
- 前端画布支持展示、拖拽、详情查看与 PRD 导出

但从技术定义上看，它仍然属于：

**多角色编排式系统 / multi-agent-inspired system**

而不是严格意义上的强多 Agent 系统。

原因在于当前系统仍有这些限制：

- 六顶帽子的执行顺序是硬编码的
- 所有 Agent 仍由同一个后端编排器统一驱动
- 没有独立的 Agent 工作记忆与长期记忆
- 没有动态仲裁、回合重试、并行协作与冲突消解机制
- 没有显式的任务对象生命周期

因此，这份 roadmap 的目标不是“一步到位重写”，而是：

1. 保留现有可运行产品壳
2. 基于当前目录结构演进
3. 每个阶段都可以独立开发、验证和演示

---

## 2. 演进目标定义

当本系统满足以下条件时，可以更合理地对外描述为“真正的多 Agent 系统”：

- 每个 Agent 拥有独立状态
- 每个 Agent 可基于自己的上下文独立产出
- Agent 间存在显式协作关系，不只是共享统一上下文
- 编排器可以动态决定下一步由谁发言
- Agent 可以并行工作并被仲裁收敛
- 结果来自协作过程，而不是单轮模板化生成

本 roadmap 以此为北极星，但采用阶段式实现。

---

## 3. 当前代码结构基线

### 前端

- [App.tsx](/Users/gujinyu/Documents/六帽协作系统/src/App.tsx)
- [useBrainstormStore.ts](/Users/gujinyu/Documents/六帽协作系统/src/store/useBrainstormStore.ts)
- [CanvasBoard.tsx](/Users/gujinyu/Documents/六帽协作系统/src/components/canvas/CanvasBoard.tsx)
- [NodeDetailPanel.tsx](/Users/gujinyu/Documents/六帽协作系统/src/components/panels/NodeDetailPanel.tsx)
- [prd.ts](/Users/gujinyu/Documents/六帽协作系统/src/lib/prd.ts)

### 后端

- [brainstormOrchestrator.ts](/Users/gujinyu/Documents/六帽协作系统/server/src/services/brainstormOrchestrator.ts)
- [promptFactory.ts](/Users/gujinyu/Documents/六帽协作系统/server/src/services/promptFactory.ts)
- [hatPrompts/index.ts](/Users/gujinyu/Documents/六帽协作系统/server/src/services/hatPrompts/index.ts)
- [qwenHatResponse.ts](/Users/gujinyu/Documents/六帽协作系统/server/src/services/qwenHatResponse.ts)
- [brainstorm.ts](/Users/gujinyu/Documents/六帽协作系统/server/src/routes/brainstorm.ts)
- [types.ts](/Users/gujinyu/Documents/六帽协作系统/server/src/types.ts)

### 共享层

- [brainstormGraph.ts](/Users/gujinyu/Documents/六帽协作系统/shared/brainstormGraph.ts)
- [brainstormLayout.ts](/Users/gujinyu/Documents/六帽协作系统/shared/brainstormLayout.ts)

Roadmap 中的演进将尽量建立在这套结构之上，而不是另起炉灶。

---

## 4. Roadmap 总览

建议按 6 个可开发版本推进。

### V3：独立 Agent 状态层

目标：从“多角色模板”升级为“独立 Agent 状态”

### V4：动态编排器

目标：从固定 `PLAN_STEPS` 升级为“蓝帽驱动的动态回合决策”

### V5：显式协作关系与任务对象

目标：让画布承载真正的协作过程，而不是只显示结果卡片

### V6：并行 Agent 与仲裁

目标：让多个 Agent 能同时工作，由蓝帽聚合和裁决

### V7：工具接入与资料型 Agent

目标：让白帽、黑帽、蓝帽不只是说话，而是能调用工具完成任务

### V8：长期记忆与人类协作

目标：形成可持续工作的设计协作工作台

---

## 5. V3：独立 Agent 状态层

### 5.1 目标

当前的六帽角色只有模板，没有持续状态。  
V3 先补齐最基础的 Agent runtime model：

- 每个帽子有独立状态
- 每个帽子有自己的上下文视图
- 蓝帽不只是“轮到谁”，而是“给谁下达任务”

### 5.2 新增概念

建议新增：

```ts
interface AgentState {
  id: HatId;
  status: "idle" | "running" | "waiting" | "done";
  memory: AgentMemory;
  lastTask?: AgentTask;
  lastOutputNodeIds: string[];
}

interface AgentTask {
  id: string;
  assignedTo: HatId;
  objective: HatObjective;
  promptContextNodeIds: string[];
  requestedBy?: HatId;
  createdAt: string;
}

interface AgentMemory {
  observations: string[];
  referencedNodeIds: string[];
  constraints: string[];
}
```

### 5.3 目录改动建议

后端新增：

- `server/src/agents/agentState.ts`
- `server/src/agents/agentMemory.ts`
- `server/src/agents/agentTask.ts`
- `server/src/agents/agentRegistry.ts`

前端新增：

- `src/types/agent.ts`
- `src/components/layout/AgentStatusBar.tsx`

### 5.4 实现重点

- orchestrator 不再只维护 `createdNodes`
- orchestrator 还要维护 `agentStates`
- 每次调用某帽子前，先为它创建 `AgentTask`
- 每次生成节点后，把结果反写到该帽子的 `AgentState`

### 5.5 验收标准

- 六顶帽子在后端具有独立 state
- 当前执行中的帽子、等待中的帽子、已完成帽子状态清晰可见
- prompt 生成时不再只依赖“全部节点”，而是可以依赖某个 agent 的视图

---

## 6. V4：动态编排器

### 6.1 目标

从当前固定的：

```ts
const PLAN_STEPS = [...]
```

升级为：

**由蓝帽基于上下文决定下一步该让谁发言**

### 6.2 新增概念

```ts
interface OrchestrationDecision {
  nextHatId: HatId;
  objective: HatObjective;
  reason: string;
  dependsOnNodeIds: string[];
}
```

### 6.3 目录改动建议

- `server/src/services/blueCoordinator.ts`
- `server/src/services/decisionPolicy.ts`
- `server/src/services/sessionRuntime.ts`

### 6.4 实现策略

第一阶段不要让蓝帽完全自由生成任意流程，建议使用：

- **规则驱动 + 蓝帽建议混合模式**

具体做法：

1. 先由规则引擎限定可选下一步
2. 再由蓝帽在候选范围内选择下一步
3. 编排器执行并记录决策原因

例如：

- 如果缺事实，优先回到白帽
- 如果风险过多但方案不明确，优先找绿帽补方向
- 如果价值和风险都已有，蓝帽可进入收敛

### 6.5 验收标准

- 去掉固定 `PLAN_STEPS`
- 每一步由运行时决策生成
- 画布或侧栏可查看“为什么下一步轮到这个 Agent”

---

## 7. V5：显式协作关系与任务对象

### 7.1 目标

让节点从“静态结果卡片”升级成“协作过程对象”。

### 7.2 新增对象类型

建议在共享图谱层新增：

```ts
type WorkItemKind =
  | "hypothesis"
  | "fact"
  | "emotion"
  | "opportunity"
  | "risk"
  | "direction"
  | "decision"
  | "open-question"
  | "requirement";
```

### 7.3 扩展边关系

当前已有：

- `supports`
- `extends`
- `challenges`
- `summarizes`
- `transforms`
- `highlights`

建议补充：

- `asks-for-evidence`
- `reframes`
- `blocks`
- `prioritizes`
- `resolves`

### 7.4 目录改动建议

- [brainstormGraph.ts](/Users/gujinyu/Documents/六帽协作系统/shared/brainstormGraph.ts)
- `server/src/services/workItemFactory.ts`
- `src/components/canvas/EdgeLegend.tsx`
- `src/components/panels/WorkItemHistoryPanel.tsx`

### 7.5 验收标准

- 节点不是单纯展示文本，而是具有明确对象语义
- 关系边更能表达协作逻辑
- 用户能看出“谁反对了谁、谁要求补证据、谁完成了收敛”

---

## 8. V6：并行 Agent 与蓝帽仲裁

### 8.1 目标

让多 Agent 进入真正的并行协作。

### 8.2 典型并行场景

- 白帽与红帽并行分析输入
- 黄帽与黑帽并行评估同一方向
- 多个绿帽子任务并行发散不同设计方案
- 蓝帽等待多个结果返回后再仲裁

### 8.3 架构建议

新增 runtime bus：

```ts
interface AgentEventBus {
  publish(event: AgentRuntimeEvent): void;
  subscribe(handler: (event: AgentRuntimeEvent) => void): void;
}
```

### 8.4 目录改动建议

- `server/src/runtime/eventBus.ts`
- `server/src/runtime/agentWorker.ts`
- `server/src/runtime/taskQueue.ts`
- `server/src/runtime/arbiter.ts`

### 8.5 前端改动

- `src/store/useBrainstormStore.ts` 需要支持并行 agent 状态更新
- 画布需要支持更密集的事件流
- 可以新增“当前运行中 Agent”状态区

### 8.6 验收标准

- 至少支持两个 Agent 并行工作
- 蓝帽能在多个结果基础上做选择或汇总
- 前端能实时表现并行协作，不会因为事件交错而出错

---

## 9. V7：工具接入与资料型 Agent

### 9.1 目标

让 Agent 从“只会回答”升级为“能完成工作”。

### 9.2 工具接入优先顺序

#### 白帽

- 读取用户研究资料
- 摘取事实信息
- 结构化输入约束

#### 黑帽

- 风险检查
- 法规/安全边界提示
- 复杂性与依赖分析

#### 蓝帽

- 自动汇总输出
- 自动产出 PRD / 设计 brief / 方案报告

### 9.3 目录改动建议

- `server/src/tools/documentReader.ts`
- `server/src/tools/riskChecker.ts`
- `server/src/tools/prdComposer.ts`
- `server/src/services/toolCalling.ts`

前端新增：

- `src/components/upload/ResearchUpload.tsx`
- `src/components/export/ExportPanel.tsx`

### 9.4 验收标准

- 白帽可读取真实资料而不是只依赖 brief
- 蓝帽最终 PRD 可融合节点和外部资料
- 系统日志中能看出哪些结果来自模型、哪些来自工具

---

## 10. V8：长期记忆与人类协作

### 10.1 目标

让系统从“单次 brainstorm”升级为“持续工作的设计协作工作台”。

### 10.2 长期记忆

建议新增：

```ts
interface AgentLongTermProfile {
  hatId: HatId;
  styleBias: string[];
  riskSensitivity?: number;
  preferredReasoningPatterns: string[];
}
```

### 10.3 人类协作

用户需要能：

- 插入评论
- 锁定节点
- 合并节点
- 指定某个 Agent 重跑
- 要求蓝帽重新收敛

### 10.4 目录改动建议

- `server/src/memory/agentProfileStore.ts`
- `server/src/memory/sessionArchiveStore.ts`
- `src/components/comments/CommentPanel.tsx`
- `src/components/actions/ReplayAgentAction.tsx`

### 10.5 验收标准

- Agent 行为跨 session 更稳定
- 用户可以真实干预协作过程
- 系统从自动生成器变成协作工作台

---

## 11. 推荐开发顺序

结合当前代码基础，推荐按这个顺序落地：

1. **V3：独立 Agent 状态层**
2. **V4：动态编排器**
3. **V5：显式协作关系与任务对象**
4. **V6：并行 Agent 与仲裁**
5. **V7：工具接入**
6. **V8：长期记忆与人类协作**

原因：

- V3/V4 是真正多 Agent 的基础
- V5 才能让可视化承载协作过程
- V6 之后多 Agent 味道会明显增强
- V7/V8 更偏产品深化与系统能力扩展

---

## 12. 每个阶段的可交付物

### V3 交付物

- AgentState 数据结构
- Agent runtime 面板
- 每顶帽子的独立运行状态

### V4 交付物

- 动态编排器
- 蓝帽调度日志
- 去硬编码化的回合流转

### V5 交付物

- 更强语义节点
- 更强语义边
- 可追踪协作链路

### V6 交付物

- 并行 agent worker
- 蓝帽仲裁
- 并行流式画布

### V7 交付物

- 文档上传
- 白帽读取资料
- 蓝帽产结构化文档

### V8 交付物

- 长期记忆
- 人类评论和干预
- 多轮设计协作工作台

---

## 13. 风险与约束

### 13.1 不建议一开始就做完全自治

如果一开始就让 Agent 完全自由调度，系统会非常不稳定。  
建议先做“规则驱动 + 局部自治”。

### 13.2 前端复杂度会显著上升

从 V5 开始，前端不再只是渲染节点，而要处理：

- 节点版本
- 边的更多语义
- 并行事件流
- 人工干预动作

### 13.3 需要尽早定义运行时事件协议

如果没有稳定的 runtime event schema，V6 以后会很容易崩。

建议在 V3 或 V4 就开始抽象：

- `agent.task.created`
- `agent.task.started`
- `agent.task.completed`
- `agent.node.created`
- `agent.edge.created`
- `agent.decision.made`

---

## 14. 建议的下一步

如果要进入真正的多 Agent 路线，最合理的下一项开发不是继续调 prompt，而是：

**先做 V3：独立 Agent 状态层**

原因：

- 它是后面所有能力的基础
- 不会破坏现有前后端结构
- 可以独立上线并验证
- 对产品可见性强，用户能立刻看到“谁在工作、谁在等待”

建议下一份实施计划就围绕：

**“V3：独立 Agent 状态层”**

来拆任务。

---

## 15. 一句话总结

这套系统从现在走向真正多 Agent 的关键，不是继续增加更多 prompt，而是逐步建立：

**独立状态 -> 动态编排 -> 显式协作 -> 并行仲裁 -> 工具能力 -> 长期记忆**

这就是本 roadmap 的主线。
