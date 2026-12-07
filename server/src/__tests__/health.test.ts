import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { loadEnv } from "../config/env.js";

describe("GET /api/health", () => {
  it("returns 200 OK and unauthenticated-fallback when GITHUB_TOKEN is unset", async () => {
    const env = loadEnv({ GITHUB_TOKEN: "", NODE_ENV: "test" });
    const app = createApp({ env });

    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: "ok",
      githubAuthMode: "unauthenticated-fallback",
      uptimeSeconds: expect.any(Number),
      cache: {
        entries: 0,
        maxEntries: 2000,
        ttlMs: 21_600_000,
      },
    });
  });

  it("returns authenticated mode when GITHUB_TOKEN is configured", async () => {
    const env = loadEnv({ GITHUB_TOKEN: "ghp_test_token_value", NODE_ENV: "test" });
    const app = createApp({ env });

    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.githubAuthMode).toBe("authenticated");
  });
});
