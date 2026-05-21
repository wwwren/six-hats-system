import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../app.js";

describe("brainstorm routes", () => {
  it("creates a session id", async () => {
    const app = createApp();
    const response = await request(app)
      .post("/api/brainstorm/sessions")
      .send({ brief: "测试 brief" });

    expect(response.status).toBe(201);
    expect(response.body.sessionId).toBeTruthy();
  });

  it("returns 400 when brief is empty", async () => {
    const app = createApp();
    const response = await request(app)
      .post("/api/brainstorm/sessions")
      .send({ brief: "" });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: "brief is required" });
  });

  it("returns 404 for a missing stream session", async () => {
    const app = createApp();
    const response = await request(app).get(
      "/api/brainstorm/sessions/missing-session/stream"
    );

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: "session not found" });
  });

  it("streams brainstorm events over sse", async () => {
    const app = createApp();
    const sessionResponse = await request(app)
      .post("/api/brainstorm/sessions")
      .send({ brief: "测试 SSE" });

    const { sessionId } = sessionResponse.body as { sessionId: string };
    const response = await request(app)
      .get(`/api/brainstorm/sessions/${sessionId}/stream`)
      .buffer()
      .parse((stream, callback) => {
        let data = "";
        stream.setEncoding("utf8");
        stream.on("data", (chunk) => {
          data += chunk;
        });
        stream.on("end", () => callback(null, data));
      });

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/event-stream");
    expect(response.headers["cache-control"]).toBe("no-cache");
    expect(response.headers.connection).toBe("keep-alive");

    const rawStream = typeof response.body === "string" ? response.body : "";

    const events = rawStream
      .trim()
      .split("\n\n")
      .map((entry) => JSON.parse(entry.replace(/^data: /, "")));

    expect(events[0]).toEqual({
      type: "session.started",
      sessionId,
      brief: "测试 SSE"
    });
    expect(events.at(-1)).toMatchObject({
      type: "session.completed",
      sessionId
    });
  });
});
