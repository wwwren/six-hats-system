import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import dotenv from "dotenv";

import { resolveServerConfig } from "./config.js";
import { createApp } from "./app.js";
import { createBrainstormRouter } from "./routes/brainstorm.js";
import { createQwenClient } from "./services/qwenClient.js";
import { createQwenHatResponseGenerator } from "./services/qwenHatResponse.js";

const currentDir = dirname(fileURLToPath(import.meta.url));
const envPathFromWorkspace = resolve(process.cwd(), "server/.env");
const envPathFromCompiledEntry = resolve(currentDir, "../../../.env");

dotenv.config({
  path: existsSync(envPathFromWorkspace)
    ? envPathFromWorkspace
    : envPathFromCompiledEntry
});

const config = resolveServerConfig();
const client = createQwenClient(config);
const app = createApp({
  brainstormRouter: createBrainstormRouter({
    model: config.model,
    generateHatResponse: createQwenHatResponseGenerator({
      client,
      model: config.model
    })
  })
});
const server = createServer(app);

server.listen(config.port, () => {
  console.log(`six-hats-server listening on port ${config.port}`);
});
