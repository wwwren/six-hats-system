# AgentState And Dynamic Orchestration Phase 1

## Status

Phase 1 已进入收尾阶段。

- [x] Task 1: Agent runtime domain types
- [x] Task 2: Session runtime and decision skeleton
- [x] Task 3: Persist agent context views back into runtime
- [x] Extra: front-end first-pass consumption for orchestration and agent runtime events
- [x] Extra: runtime activity timeline for mock and live workflow
- [ ] Follow-up: Phase 2 kickoff and candidate scoring evolution

## Goal

给六帽 brainstorm runtime 增加独立 `AgentState`、`AgentTask`、`SessionRuntime` 与动态编排决策骨架，让后端不再只维护 `createdNodes`，同时把这些运行时状态真正暴露给前端。

## Actual Outcome

当前实现已经超出原始 Phase 1 范围。

### Back-end runtime

- 已新增独立 runtime 领域对象：
  - `server/src/agents/agentMemory.ts`
  - `server/src/agents/agentTask.ts`
  - `server/src/agents/agentState.ts`
  - `server/src/agents/agentRegistry.ts`
- 已新增 runtime orchestration/service 骨架：
  - `server/src/services/sessionRuntime.ts`
  - `server/src/services/decisionPolicy.ts`
  - `server/src/services/blueCoordinator.ts`
  - `server/src/services/brainstormOrchestrator.ts`
- `BrainstormStreamEvent` 已支持：
  - `orchestration.decision`
  - `agent.task.started`
  - `agent.state.updated`
- `OrchestrationDecision` 已从简单 `reason` 升级到结构化决策：
  - `reasonCodes`
  - `explanation`
  - `dependsOnNodeIds`
  - `candidateHatIds`
  - `candidateObjectives`
- orchestrator 已从固定 `PLAN_STEPS` 执行器演进为：
  - bootstrap agenda
  - pending step runtime
  - candidate filtering
  - decision selection
  - dependency-scoped prompt context

### Front-end runtime visibility

这部分是对原计划的超额完成项。

- 前端已消费 `orchestration.decision`
- 前端已消费 `agent.task.started`
- 前端已消费 `agent.state.updated`
- 已落地 `AgentStatusBar`
- mock mode 与 live mode 已统一到同一套 runtime 语义
- 已新增 runtime activity timeline，用于展示：
  - 蓝帽派单
  - Agent 进入 running
  - 节点产出
  - Agent 完成

## Scope Correction

原始 Phase 1 文档里有一条“本阶段刻意不做前端 `AgentStatusBar`”的约束。  
这条约束已经被当前实现状态覆盖，不再成立。

当前更准确的范围定义应为：

- Phase 1 不仅完成了后端 runtime 骨架
- 还完成了第一版前端 runtime 可见化
- 但尚未进入真正的 candidate scoring / arbitration 阶段

## Verification

当前实现对应的主要验证覆盖包括：

- `server/src/test/brainstormOrchestrator.test.ts`
- `server/src/test/blueCoordinator.test.ts`
- `src/test/store.test.ts`
- `src/test/mockWorkflow.test.ts`
- `src/test/App.test.tsx`

根目录回归命令：

```bash
npm test
```

## Remaining Work

Phase 1 还剩下的工作不再是补 runtime 数据结构，而是把下一阶段单独立项并推进：

- [x] 将 Phase 1 文档回填为真实进度
- [x] 将运行时过程从静态状态面板补到 activity timeline
- [x] 把前端超额完成项写回计划文档
- [ ] 进入 Phase 2：候选评分、仲裁策略和更强的蓝帽动态编排

## Notes For The Next Implementer

如果你现在接手这个分支，应该把 Phase 1 视为“完成并已收尾”，不要再继续往这份文档里塞新需求。  
下一步请直接参考 Phase 2 计划文档推进。
