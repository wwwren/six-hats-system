import cors from "cors";
import express from "express";

import { createBrainstormRouter } from "./routes/brainstorm.js";

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_request, response) => {
    response.json({ ok: true, service: "six-hats-server" });
  });

  app.use("/api/brainstorm", createBrainstormRouter());

  return app;
}
