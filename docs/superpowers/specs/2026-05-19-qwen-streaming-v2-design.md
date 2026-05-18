# 通义流式六帽协作 V2 设计说明

**日期：** 2026-05-19  
**状态：** 待评审  
**范围：** 在现有前端 MVP 基础上，接入基于通义模型的真实流式协作能力

---

## 1. 目标

V2 的目标是在不推翻现有 React Flow 前端结构的前提下，把当前“同步 mock 生成整套节点”的模式升级为“真实模型多轮协作、逐步流式产出节点”的模式。

用户输入设计议题后，系统需要：

- 通过后端 Express 代理安全调用通义模型
- 按既定六帽协作流程分轮次、分角色发起模型调用
- 在生成过程中持续把节点和连线事件推送给前端
- 让前端画布边接收边渲染，形成可见的协作过程

V2 不追求长期会话、多人协作或复杂持久化，只聚焦“真实 LLM + 流式六帽工作流”这一条主线。

---

## 2. 设计原则

### 2.1 保留现有前端信息结构

当前 MVP 的五区布局已经完成验证：

- 顶部项目栏
- 左侧六帽角色栏
- 中间 React Flow 画布
- 右侧节点详情面板
- 底部轮次时间轴与话题输入区

V2 不改这套结构，只替换“数据从哪里来、怎么渐进进入页面”。

### 2.2 前后端职责明确

前端只负责：

- 发起 session
- 订阅服务端事件流
- 把事件增量写入 Zustand store
- 渲染当前 session 的 nodes / edges / status

后端负责：

- 保存 API Key
- 编排多轮多帽调用顺序
- 校验和标准化模型输出
- 将结构化结果转换为前端可消费的流式事件

### 2.3 模型输出必须先标准化再入库

模型不能直接决定真实画布节点 ID、边 ID 或布局坐标。  
模型只负责返回语义化内容，系统负责把内容转换成确定的节点和连线。

这能避免：

- 模型输出不稳定导致的前端渲染异常
- source id 引用不存在
- 节点数据结构在不同调用间不一致

### 2.4 以“多次调用 + SSE”优先，不做过度架构

当前 V2 采用：

- **多次模型调用**：每个帽子一次调用，按轮次串行推进
- **SSE**：后端向前端单向推送事件

不采用：

- WebSocket
- 多用户共享频道
- 数据库存储
- 工作队列

原因是它们都超出 V2 的最小可用范围。

---

## 3. 官方接口选择

V2 不再使用 OpenAI 作为实际模型提供方，而改为 **阿里云百炼通义模型**。

推荐方案：

- 使用 **OpenAI Node SDK**
- 将 `apiKey` 配置为 `DASHSCOPE_API_KEY`
- 将 `baseURL` 指向百炼兼容接口
- 优先采用 **Responses API + stream: true**

推荐依据来自阿里云百炼官方文档：

- 百炼支持 OpenAI 兼容 **Responses API**
- Node.js 示例支持 `responses.create({... stream: true })`
- 流式输出事件中可消费 `response.output_text.delta`

参考文档：

- [OpenAI Responses接口兼容（阿里云百炼）](https://help.aliyun.com/zh/model-studio/compatibility-with-openai-responses-api)
- [OpenAI Responses API 参考（阿里云百炼）](https://help.aliyun.com/zh/model-studio/qwen-api-via-openai-responses)

默认配置约定：

- 国内地域：`https://dashscope.aliyuncs.com/compatible-mode/v1`
- 国际地域：`https://dashscope-intl.aliyuncs.com/api/v2/apps/protocols/compatible-mode/v1`
- 默认模型：`qwen3.6-plus`

如果后续发现账户权限、地域或模型成本需要调整，允许通过环境变量覆盖。

---

## 4. 协作流程设计

V2 继续沿用当前产品定义的三轮协作，只是从 mock 改成真实模型调用。

### Round 1：问题理解

1. Blue Hat：输出任务定义节点
2. White Hat：输出事实与限制节点
3. Red Hat：输出情绪与隐性需求节点

### Round 2：多角度扩展

1. Yellow Hat：基于前面上下文输出价值机会节点
2. Black Hat：输出关键风险节点
3. Green Hat：输出创意发散节点

### Round 3：方案收敛

1. Blue Hat：输出阶段汇总节点
2. Green Hat：输出设计方向节点
3. Black Hat：输出高风险方案标记节点
4. Yellow Hat：输出高价值方案标记节点
5. Blue Hat：输出最终设计建议节点

### 调用顺序

后端编排必须严格串行，原因是后一个帽子要依赖前面的上下文节点。

每一步调用完成后：

1. 校验模型输出
2. 转成 `CanvasNode`
3. 根据来源关系生成 `CanvasEdge`
4. 立刻通过 SSE 推送给前端

---

## 5. 输出协议设计

### 5.1 模型输出结构

每个帽子的单次调用都要求模型只返回一个 JSON 对象，不允许返回 Markdown 或解释文本。

统一结构如下：

```ts
interface HatResponsePayload {
  title: string;
  summary: string;
  content: string;
  kind:
    | "task"
    | "fact"
    | "emotion"
    | "opportunity"
    | "risk"
    | "idea"
    | "direction"
    | "summary"
    | "recommendation";
  sourceHints: string[];
  tags: string[];
  priority?: "high" | "medium" | "low";
}
```

约束说明：

- `title`：节点标题，适合卡片展示
- `summary`：单段短摘要，供节点卡片使用
- `content`：右侧详情面板的完整内容
- `kind`：必须与当前帽子所在阶段允许的类型一致
- `sourceHints`：引用上游节点标题或语义关键词，不是节点 id
- `tags`：关键词标签
- `priority`：仅在风险/价值类节点上允许出现

### 5.2 为什么不用真实 sourceNodeIds 让模型返回

模型不应该接触真实节点 ID，因为：

- 每次 session id 都不同
- 节点创建顺序是系统内部实现细节
- 让模型返回系统 id 会显著提高失败率

因此模型只返回 `sourceHints`，由后端做映射。

### 5.3 后端标准化逻辑

后端把模型输出转成系统节点时需要补全：

- `id`
- `hatId`
- `round`
- `sourceNodeIds`
- `position`

其中：

- `id` 按 `r{round}-{hatId}-{index}` 生成
- `sourceNodeIds` 通过 `sourceHints -> existing nodes` 映射
- `position` 继续复用当前 `layout.ts` 规则

---

## 6. SSE 事件协议

前端不直接消费模型原始 token 流，而是消费服务端整理后的 session 事件流。

### 6.1 事件类型

```ts
type BrainstormStreamEvent =
  | { type: "session.started"; sessionId: string; brief: string }
  | { type: "round.started"; sessionId: string; round: 1 | 2 | 3; hatId: HatId }
  | { type: "node.created"; sessionId: string; node: CanvasNode }
  | { type: "edge.created"; sessionId: string; edge: CanvasEdge }
  | { type: "session.completed"; sessionId: string; completedAt: string }
  | { type: "session.error"; sessionId: string; message: string };
```

### 6.2 推送策略

后端应按以下顺序发送：

1. `session.started`
2. 每次帽子调用前发送 `round.started`
3. 节点生成后发送一个 `node.created`
4. 连线生成后逐条发送 `edge.created`
5. 全部完成后发送 `session.completed`
6. 任一步失败时发送 `session.error`

前端接收策略：

- `session.started`：创建 session 初始壳
- `round.started`：更新 `currentRound` 和运行中的 hat 状态
- `node.created`：追加节点
- `edge.created`：追加连线
- `session.completed`：设置 `status = complete`
- `session.error`：设置错误态并保留已生成结果

---

## 7. 后端架构

新增一个最小 Express 服务，目录建议为：

```text
server/
  app.ts
  index.ts
  config.ts
  routes/brainstorm.ts
  services/qwenClient.ts
  services/brainstormOrchestrator.ts
  services/promptFactory.ts
  services/sourceResolver.ts
  services/streamWriter.ts
  types.ts
```

### 7.1 模块职责

- `config.ts`
  读取环境变量，例如 `PORT`、`DASHSCOPE_API_KEY`、`QWEN_BASE_URL`、`QWEN_MODEL`

- `qwenClient.ts`
  创建通义兼容模式的 OpenAI SDK client

- `promptFactory.ts`
  生成每个帽子、每个轮次的 system/user prompt

- `sourceResolver.ts`
  根据 `sourceHints` 在现有节点中匹配 `sourceNodeIds`

- `brainstormOrchestrator.ts`
  控制整个三轮流程，串行执行调用并产出领域事件

- `streamWriter.ts`
  将领域事件编码为 SSE 响应

- `routes/brainstorm.ts`
  提供前端使用的 API 路由

### 7.2 API 设计

#### `POST /api/brainstorm/sessions`

作用：

- 创建一个新的流式 brainstorm session
- 返回 `sessionId`

请求：

```json
{
  "brief": "为 AI 健康助手设计首次问诊后的结果解释体验"
}
```

响应：

```json
{
  "sessionId": "uuid"
}
```

#### `GET /api/brainstorm/sessions/:sessionId/stream`

作用：

- 建立 SSE 通道
- 启动该 session 的六帽协作编排
- 持续返回结构化事件

说明：

- 这是 V2 的主入口
- 前端在创建 session 后马上连接这个流
- 当前 V2 不要求断线续连

---

## 8. 前端改造方案

前端 UI 不重画，主要修改状态层和数据接入方式。

### 8.1 Store 从同步执行改为流式会话

当前 store 中的：

- `runWorkflow(brief)` 同步生成完整 session

需要改为：

- `startSession(brief)`：请求后端创建 session
- `connectSessionStream(sessionId)`：连接 SSE
- `applyStreamEvent(event)`：消费单条事件
- `reset()`：清空本地状态

### 8.2 保留 mock fallback

V2 应保留现有 mock workflow，原因是：

- 当未配置 `DASHSCOPE_API_KEY` 时，仍能本地运行演示
- 后端不可用时，前端可退回 mock
- 测试环境不需要真实调用外部模型

建议增加一个运行模式：

```ts
type WorkflowMode = "mock" | "live";
```

其中：

- 开发时默认 `mock`
- 配置启用后可切换到 `live`

### 8.3 顶部与输入区反馈

为让“真实流式生成”体验更清楚，顶部栏和输入区应增加轻量反馈：

- 当前模式：Mock / Live
- 当前阶段：Round 1 / 2 / 3
- 当前帽子：Blue / White / ...
- 是否连接中、生成中、完成、失败

不新增复杂 loading 动画，只做轻量状态文案。

---

## 9. 错误处理

V2 的错误处理遵循“尽量保留已生成结果”的原则。

### 9.1 后端错误

场景包括：

- API Key 缺失
- 通义接口超时
- 模型返回非 JSON
- 字段缺失
- SSE 连接异常

处理方式：

- 服务端发送 `session.error`
- 关闭 SSE
- 错误信息应对用户友好，不直接暴露完整底层异常

### 9.2 前端错误

场景包括：

- SSE 连接失败
- 事件 JSON 解析失败
- 事件结构不合法

处理方式：

- 在 store 中记录错误信息
- 保留当前已渲染节点
- 在顶部栏显示“本次协作中断，可重试”

---

## 10. 测试策略

### 10.1 前端

保留并扩展当前 Vitest 测试：

- store 在接收 `session.started` / `node.created` / `edge.created` / `session.completed` 时是否正确更新
- 在错误事件下是否保留已有节点
- `App` 在 live 模式下是否显示流式状态

### 10.2 后端

新增后端单元测试与路由测试：

- `promptFactory` 是否为各帽子生成正确 prompt
- `sourceResolver` 是否能稳定解析 `sourceHints`
- `brainstormOrchestrator` 是否按顺序发出事件
- SSE 路由是否按预期输出 `text/event-stream`

### 10.3 集成验证

本地完整链路应验证：

1. 启动 Express 服务
2. 启动前端
3. 输入一个 brief
4. 前端能看到节点逐步出现
5. 点击节点后详情正常显示

---

## 11. 不在 V2 范围内

以下内容明确排除：

- 多人实时协作
- 用户登录
- 会话历史持久化
- 节点编辑、删除、合并
- 导出 PRD / 报告
- 上传研究资料给白帽读取
- 蓝帽自动生成完整长文档
- 模型工具调用编排

---

## 12. 推荐实施顺序

1. 新增通义 Express 服务骨架与环境配置
2. 抽象六帽 orchestrator 与 prompt 生成
3. 打通 SSE 输出
4. 前端 store 接入流式事件
5. UI 增加 live/mock 模式与状态反馈
6. 保留 mock fallback 并补齐测试

---

## 13. 结论

这版 V2 方案的核心是：

- 前端保留现有产品形态
- 后端新增最小 Express 代理
- 使用通义模型兼容模式 Responses API
- 采用多次调用串行编排六帽协作
- 通过 SSE 让节点逐步进入 React Flow 画布

这样可以用最小复杂度获得“真实多 Agent 协作正在发生”的产品体验，并为后续 V3-V8 的编辑、持久化、多人协作和文档导出保留清晰扩展点。
