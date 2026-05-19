import { createServer } from "node:http";

import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 8787);
const app = createApp();
const server = createServer(app);

server.listen(port, () => {
  console.log(`six-hats-server listening on port ${port}`);
});
