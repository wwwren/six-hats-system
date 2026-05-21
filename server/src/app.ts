import cors from "cors";
import express from "express";
import type { Router } from "express";

import { createBrainstormRouter } from "./routes/brainstorm.js";

interface CreateAppInput {
  brainstormRouter?: Router;
}

export function createApp(input: CreateAppInput = {}) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_request, response) => {
    response.json({ ok: true, service: "six-hats-server" });
  });

  app.use("/api/brainstorm", input.brainstormRouter ?? createBrainstormRouter());

  return app;
}
