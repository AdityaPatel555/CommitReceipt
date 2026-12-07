import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import type { ReceiptData } from "@commitreceipt/shared";
import { createApp } from "../app.js";
import { loadEnv } from "../config/env.js";
import { createRequestLogger, type RequestLogEntry } from "../middleware/requestLogger.js";
import { TtlCache } from "../services/cacheService.js";
import type { GitHubClient } from "../services/githubClient.js";
import { AppError } from "../utils/errors.js";

function makeMockClient(): GitHubClient {
  return {
    fetchUserActivity: vi.fn(async (username: string) => ({
      profile: {
        login: username,
        name: "Mock User",
        type: "User",
        html_url: `https://github.com/${username}`,
        public_repos: 5,
      },
      repos: [
        { name: "demo", fork: false, stargazers_count: 42, language: "TypeScript" },
      ],
      events: [
        {
          type: "PushEvent",
          created_at: "2026-12-07T01:30:00Z",
          payload: { size: 4 },
        },
      ],
      calendar: null,
    })),
    fetchRepoActivity: vi.fn(async (owner: string, repo: string) => ({
      repo: {
        name: repo,
        full_name: `${owner}/${repo}`,
        html_url: `https://github.com/${owner}/${repo}`,
        stargazers_count: 1500,
        forks_count: 200,
        open_issues_count: 15,
        language: "TypeScript",
      },
      commits: [
        {
          sha: "abc123",
          commit: { author: { date: "2026-12-07T02:00:00Z" } },
        },
      ],
      languages: { TypeScript: 5000 },
    })),
  };
}

describe("Receipt API integration", () => {
  it("serves MISS then HIT from 6h TTL cache for User Mode and Repo Mode", async () => {
    const githubClient = makeMockClient();
    const cache = new TtlCache<ReceiptData>();
    const env = loadEnv({ NODE_ENV: "test", ALLOWED_ORIGIN: "http://localhost:5173" });
    const app = createApp({ env, cache, githubClient });

    const first = await request(app)
      .get("/api/receipt/torvalds?tzOffset=0")
      .set("Origin", "http://localhost:5173");

    expect(first.status).toBe(200);
    expect(first.headers["x-cache"]).toBe("MISS");
    expect(first.headers["cache-control"]).toBe("public, max-age=300");
    expect(first.headers["x-content-type-options"]).toBe("nosniff");
    expect(first.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(first.body.cached).toBe(false);
    expect(first.body.totals.totalMrrDisplay).toBe("$0.00");

    const second = await request(app).get("/api/receipt/torvalds?tzOffset=0");
    expect(second.status).toBe(200);
    expect(second.headers["x-cache"]).toBe("HIT");
    expect(second.body.cached).toBe(true);
    expect(githubClient.fetchUserActivity).toHaveBeenCalledTimes(1);

    const repoRes = await request(app).get("/api/receipt/repo/facebook/react");
    expect(repoRes.status).toBe(200);
    expect(repoRes.headers["x-cache"]).toBe("MISS");
    expect(repoRes.body.mode).toBe("repo");
    expect(repoRes.body.subject.handle).toBe("facebook/react");

    const repoCached = await request(app).get("/api/receipt/repo/facebook/react");
    expect(repoCached.headers["x-cache"]).toBe("HIT");
    expect(githubClient.fetchRepoActivity).toHaveBeenCalledTimes(1);
  });

  it("blocks unauthorized CORS origins and maps 400/404/503/500 to ApiErrorResponse", async () => {
    const githubClient = makeMockClient();
    vi.mocked(githubClient.fetchUserActivity).mockImplementation(async (username) => {
      if (username === "missing-user") {
        throw new AppError(404, "NOT_FOUND", "User not found");
      }
      if (username === "limit-user") {
        throw new AppError(503, "GITHUB_RATE_LIMITED", "Rate limit", 90);
      }
      throw new Error("Database explosion secret detail");
    });

    const env = loadEnv({
      NODE_ENV: "production",
      ALLOWED_ORIGIN: "https://commitreceipt.vercel.app",
    });
    const app = createApp({ env, githubClient });

    const evilOrigin = await request(app)
      .get("/api/health")
      .set("Origin", "https://evil.example.com");
    expect(evilOrigin.headers["access-control-allow-origin"]).toBeUndefined();

    const invalid = await request(app).get("/api/receipt/bad--user");
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("INVALID_INPUT");

    const badTz = await request(app).get("/api/receipt/torvalds?tzOffset=9999");
    expect(badTz.status).toBe(400);
    expect(badTz.body.error.code).toBe("INVALID_INPUT");

    const notFound = await request(app).get("/api/receipt/missing-user");
    expect(notFound.status).toBe(404);
    expect(notFound.body.error.code).toBe("NOT_FOUND");

    const ghLimited = await request(app).get("/api/receipt/limit-user");
    expect(ghLimited.status).toBe(503);
    expect(ghLimited.body.error).toEqual({
      code: "GITHUB_RATE_LIMITED",
      message: "Rate limit",
      retryAfterSeconds: 90,
    });

    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const internalErr = await request(app).get("/api/receipt/boom");
    expect(internalErr.status).toBe(500);
    expect(internalErr.body.error.code).toBe("INTERNAL_ERROR");
    expect(JSON.stringify(internalErr.body)).not.toContain("Database explosion");
    errSpy.mockRestore();
  });

  it("enforces IP rate limiting with 429 RATE_LIMITED JSON envelope", async () => {
    const env = loadEnv({
      NODE_ENV: "test",
      RATE_LIMIT_MAX: "2",
      RATE_LIMIT_WINDOW_MS: "60000",
    });
    const app = createApp({ env, githubClient: makeMockClient() });

    expect((await request(app).get("/api/receipt/u1")).status).toBe(200);
    expect((await request(app).get("/api/receipt/u2")).status).toBe(200);

    const blocked = await request(app).get("/api/receipt/u3");
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe("RATE_LIMITED");
    expect(blocked.body.error.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("logs sanitized request metrics without leaking IPs or Authorization headers", async () => {
    const logs: RequestLogEntry[] = [];
    const logger = createRequestLogger((entry) => logs.push(entry));
    const express = (await import("express")).default;
    const miniApp = express();
    miniApp.use(logger);
    miniApp.get("/api/receipt/octocat", (_req, res) => {
      res.setHeader("X-Cache", "MISS");
      res.status(200).json({ ok: true });
    });

    await request(miniApp)
      .get("/api/receipt/octocat")
      .set("Authorization", "Bearer super-secret-token")
      .set("X-Forwarded-For", "203.0.113.42");

    expect(logs).toHaveLength(1);
    const serialized = JSON.stringify(logs[0]);
    expect(serialized).not.toContain("super-secret-token");
    expect(serialized).not.toContain("203.0.113.42");
    expect(logs[0]).not.toHaveProperty("ip");
    expect(logs[0]).toMatchObject({
      event: "http_request",
      method: "GET",
      path: "/api/receipt/octocat",
      statusCode: 200,
      cacheStatus: "MISS",
    });
  });

  it("includes Helmet security headers and never leaks GITHUB_TOKEN in responses", async () => {
    const secretToken = "ghp_super_secret_audit_token_12345";
    const env = loadEnv({
      NODE_ENV: "production",
      GITHUB_TOKEN: secretToken,
      ALLOWED_ORIGIN: "https://commitreceipt.vercel.app",
    });
    const app = createApp({ env, githubClient: makeMockClient() });

    const healthRes = await request(app).get("/api/health");
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers["x-content-type-options"]).toBe("nosniff");
    expect(healthRes.headers["x-frame-options"]).toBe("SAMEORIGIN");
    expect(healthRes.headers["referrer-policy"]).toBe("no-referrer");
    expect(JSON.stringify(healthRes.body)).not.toContain(secretToken);

    const receiptRes = await request(app).get("/api/receipt/torvalds");
    expect(receiptRes.status).toBe(200);
    expect(JSON.stringify(receiptRes.body)).not.toContain(secretToken);
    expect(JSON.stringify(receiptRes.headers)).not.toContain(secretToken);
  });

  it("returns consistent cached results across offsets in the same nearest-hour bucket for User and Repo modes", async () => {
    const githubClient: GitHubClient = {
      fetchUserActivity: vi.fn(async (username: string) => ({
        profile: {
          login: username,
          name: "Boundary Dev",
          type: "User",
          html_url: `https://github.com/${username}`,
          public_repos: 3,
        },
        repos: [
          { name: "app", fork: false, stargazers_count: 10, language: "TypeScript" },
        ],
        events: [
          {
            type: "PushEvent",
            // 18:45 UTC -> 23:45 in bucket -5 (-300 & -330), vs 00:45 in bucket -6 (-360)
            created_at: "2026-12-07T18:45:00Z",
            payload: { size: 5 },
          },
        ],
        calendar: null,
      })),
      fetchRepoActivity: vi.fn(async (owner: string, repo: string) => ({
        repo: {
          name: repo,
          full_name: `${owner}/${repo}`,
          html_url: `https://github.com/${owner}/${repo}`,
          stargazers_count: 100,
          forks_count: 10,
          open_issues_count: 2,
          language: "TypeScript",
        },
        commits: [
          {
            sha: "boundary-sha",
            commit: { author: { date: "2026-12-07T18:45:00Z" } },
          },
        ],
        languages: { TypeScript: 2000 },
      })),
    };

    const cache = new TtlCache<ReceiptData>();
    const env = loadEnv({ NODE_ENV: "test", ALLOWED_ORIGIN: "http://localhost:5173" });
    const app = createApp({ env, cache, githubClient });

    // Warm User Mode with -330 (rounds to bucket -5 -> canonical -300)
    const user330 = await request(app).get("/api/receipt/boundary?tzOffset=-330");
    expect(user330.status).toBe(200);
    expect(user330.headers["x-cache"]).toBe("MISS");
    expect(user330.body.cached).toBe(false);
    expect(
      user330.body.metrics.find((m: { key: string }) => m.key === "afterMidnight")
        ?.numericValue
    ).toBe(0);

    // Repeat with -300 -> cache HIT with identical metrics
    const user300 = await request(app).get("/api/receipt/boundary?tzOffset=-300");
    expect(user300.status).toBe(200);
    expect(user300.headers["x-cache"]).toBe("HIT");
    expect(user300.body.cached).toBe(true);
    expect(user300.body.metrics).toEqual(user330.body.metrics);
    expect(githubClient.fetchUserActivity).toHaveBeenCalledTimes(1);

    // -360 uses bucket -6 -> cache MISS and classifies 18:45Z as 00:45 after midnight
    const user360 = await request(app).get("/api/receipt/boundary?tzOffset=-360");
    expect(user360.status).toBe(200);
    expect(user360.headers["x-cache"]).toBe("MISS");
    expect(
      user360.body.metrics.find((m: { key: string }) => m.key === "afterMidnight")
        ?.numericValue
    ).toBe(5);
    expect(githubClient.fetchUserActivity).toHaveBeenCalledTimes(2);

    // Warm Repo Mode with -330, hit with -300, miss with -360
    const repo330 = await request(app).get(
      "/api/receipt/repo/acme/boundary?tzOffset=-330"
    );
    expect(repo330.status).toBe(200);
    expect(repo330.headers["x-cache"]).toBe("MISS");
    expect(
      repo330.body.metrics.find((m: { key: string }) => m.key === "afterMidnight")
        ?.numericValue
    ).toBe(0);

    const repo300 = await request(app).get(
      "/api/receipt/repo/acme/boundary?tzOffset=-300"
    );
    expect(repo300.status).toBe(200);
    expect(repo300.headers["x-cache"]).toBe("HIT");
    expect(repo300.body.cached).toBe(true);
    expect(repo300.body.metrics).toEqual(repo330.body.metrics);
    expect(githubClient.fetchRepoActivity).toHaveBeenCalledTimes(1);

    const repo360 = await request(app).get(
      "/api/receipt/repo/acme/boundary?tzOffset=-360"
    );
    expect(repo360.status).toBe(200);
    expect(repo360.headers["x-cache"]).toBe("MISS");
    expect(
      repo360.body.metrics.find((m: { key: string }) => m.key === "afterMidnight")
        ?.numericValue
    ).toBe(1);
    expect(githubClient.fetchRepoActivity).toHaveBeenCalledTimes(2);
  });
});
