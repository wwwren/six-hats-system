# AgentState And Dynamic Orchestration Phase 2

## Goal

在 Phase 1 已完成的独立 `AgentState`、结构化 `OrchestrationDecision` 与前端 runtime 可见化基础上，把编排策略从“规则驱动的候选解锁”推进到“候选评分 + 蓝帽仲裁”的真正动态编排。

## Focus

Phase 2 聚焦四件事：

1. 候选评分
2. 蓝帽仲裁
3. 更真实的 reason generation
4. 依赖图可视化入口

## Planned Outcomes

### 1. Candidate scoring

- 为 ready candidates 增加统一 scoring 结构
- 评分至少覆盖：
  - dependency completeness
  - round coverage
  - objective priority
  - output freshness
  - hat diversity
- 输出从单一选中项升级为：
  - sorted candidates
  - winner score
  - loser explanations

### 2. Blue arbitration layer

- `blueCoordinator` 不再只做规则优先级选择
- 蓝帽应能基于当前 runtime 状态产出：
  - 为什么现在轮到这个 hat
  - 为什么其他候选暂时不执行
  - 当前 session 还缺什么信息

### 3. Richer decision metadata

- `reasonCodes` 从静态映射升级成更接近 runtime 的生成逻辑
- 结构化决策建议新增：
  - `scores`
  - `winningFactors`
  - `blockedCandidates`
  - `missingSignals`

### 4. Dependency graph visibility

- 前端增加依赖关系的轻量展示入口
- 第一版不要求完整 graph editor
- 只要能回答：
  - 当前决策依赖了哪些节点
  - 哪些候选因为缺依赖而被阻塞

## Proposed Tasks

### Task 1: Introduce candidate scoring model

**Files**

- `server/src/services/decisionPolicy.ts`
- `server/src/services/blueCoordinator.ts`
- `server/src/types.ts`
- `server/src/test/blueCoordinator.test.ts`

**Done when**

- 每个 ready candidate 都有评分
- 最终选中项可解释为“为什么分更高”

### Task 2: Emit richer arbitration metadata

**Files**

- `server/src/services/brainstormOrchestrator.ts`
- `server/src/types.ts`
- `server/src/test/brainstormOrchestrator.test.ts`

**Done when**

- `orchestration.decision` 里带有 candidate ranking 和 blocked summary

### Task 3: Surface dependency and blocked state in UI

**Files**

- `src/store/useBrainstormStore.ts`
- `src/components/layout/TimelineBar.tsx`
- `src/test/store.test.ts`
- `src/test/App.test.tsx`

**Done when**

- 用户可以看见当前 winner
- 用户可以看见至少一条 blocked candidate explanation
- 用户可以看见 winner 依赖的节点数量或节点标题

## Test Plan

- `npm test`
- `npm test -- --run server/src/test/blueCoordinator.test.ts`
- `npm test -- --run server/src/test/brainstormOrchestrator.test.ts`
- `npm test -- --run src/test/store.test.ts src/test/App.test.tsx`

## Non-goals

本阶段暂不做：

- 完整 agent memory 长期持久化
- 可编辑的 orchestration graph designer
- 基于 LLM 的自由编排自治

## Exit Criteria

Phase 2 完成时，应满足：

- 编排不再只是“谁 ready 谁先上”的规则优先级
- 决策结果能解释 winner 和 blocked candidates
- 前端可以看到当前依赖、候选和阻塞原因
