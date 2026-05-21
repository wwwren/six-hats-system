# 六帽协作系统 MVP

一个基于 `React + TypeScript + React Flow + Tailwind CSS + Zustand` 的六帽多 Agent brainstorm 前端 MVP。

## 已实现内容

- 顶部项目栏
- 左侧六帽角色栏
- 中间 React Flow 无边画布
- 右侧节点详情面板
- 底部协作轮次时间轴
- 底部话题输入区
- Mock 六帽协作工作流
- 节点与连线生成
- V2 Live 模式骨架
- Express + 通义千问代理服务
- SSE 增量节点事件流

## 本地运行

```bash
npm install
npm run dev
```

## 启动 V2 Live 模式

1. 前端环境变量

```bash
cp .env.example .env
```

2. 服务端环境变量

```bash
cp server/.env.example server/.env
```

然后把 `server/.env` 里的 `DASHSCOPE_API_KEY` 改成你的通义 API Key。

3. 启动服务端

```bash
npm run dev:server
```

4. 启动前端

```bash
npm run dev
```

5. 在页面底部切换到 `Live`，输入设计议题并点击 `Run Workflow`

默认情况下前端会连接 `http://localhost:8787`。如果你的后端地址不同，可以在根目录 `.env` 里修改 `VITE_API_BASE_URL`。

## 测试与构建

```bash
npm test
npm run build
npm run test:server
npm run build:server
```
