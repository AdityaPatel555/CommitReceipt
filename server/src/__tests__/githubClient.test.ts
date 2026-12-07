import { describe, expect, it, vi } from "vitest";
import { createGitHubClient } from "../services/githubClient.js";
import { AppError } from "../utils/errors.js";

function jsonResponse(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

describe("githubClient", () => {
  it("fetches user profile, repos, and events in REST-only mode without token", async () => {
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      const reqHeaders = (init?.headers ?? {}) as Record<string, string>;
      expect(reqHeaders.Authorization).toBeUndefined();
      expect(reqHeaders["User-Agent"]).toBe("CommitReceipt-App");

      if (url.endsWith("/users/torvalds")) {
        return jsonResponse({
          login: "torvalds",
          name: "Linus Torvalds",
          type: "User",
          html_url: "https://github.com/torvalds",
          public_repos: 11,
        });
      }
      if (url.includes("/users/torvalds/repos")) {
        return jsonResponse([
          {
            name: "linux",
            fork: false,
            stargazers_count: 184200,
            language: "C",
          },
        ]);
      }
      if (url.includes("/users/torvalds/events/public")) {
        return jsonResponse([
          {
            type: "PushEvent",
            created_at: "2026-12-07T02:00:00Z",
            payload: { size: 3 },
          },
        ]);
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const client = createGitHubClient({ fetchImpl: fetchMock });
    const bundle = await client.fetchUserActivity("torvalds");

    expect(bundle.profile.login).toBe("torvalds");
    expect(bundle.repos).toHaveLength(1);
    expect(bundle.events).toHaveLength(1);
    expect(bundle.calendar).toBeNull();
  });

  it("enriches user bundle via GraphQL when token is set and paginates events up to 2 pages", async () => {
    const page1 = Array.from({ length: 100 }, (_, i) => ({
      type: "PushEvent",
      created_at: `2026-12-01T0${i % 5}:00:00Z`,
      payload: { size: 1 },
    }));

    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      const reqHeaders = (init?.headers ?? {}) as Record<string, string>;
      expect(reqHeaders.Authorization).toBe("Bearer secret-pat");

      if (url.endsWith("/users/octocat")) {
        return jsonResponse({
          login: "octocat",
          name: "The Octocat",
          type: "User",
          html_url: "https://github.com/octocat",
          public_repos: 8,
        });
      }
      if (url.includes("/users/octocat/repos")) {
        return jsonResponse([]);
      }
      if (url.includes("events/public?per_page=100&page=1")) {
        return jsonResponse(page1);
      }
      if (url.includes("events/public?per_page=100&page=2")) {
        return jsonResponse([
          {
            type: "PushEvent",
            created_at: "2026-11-30T10:00:00Z",
            payload: { size: 2 },
          },
        ]);
      }
      if (url.endsWith("/graphql")) {
        return jsonResponse({
          data: {
            user: {
              contributionsCollection: {
                contributionCalendar: {
                  totalContributions: 412,
                  weeks: [
                    {
                      contributionDays: [
                        { contributionCount: 2, date: "2026-12-06" },
                        { contributionCount: 5, date: "2026-12-07" },
                      ],
                    },
                  ],
                },
              },
            },
          },
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const client = createGitHubClient({
      token: "secret-pat",
      fetchImpl: fetchMock,
    });
    const bundle = await client.fetchUserActivity("octocat");

    expect(bundle.events).toHaveLength(101);
    expect(bundle.calendar?.totalContributions).toBe(412);
  });

  it("falls back silently to REST-only if GraphQL fails", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.endsWith("/users/octocat")) {
        return jsonResponse({
          login: "octocat",
          name: "Octocat",
          type: "User",
          html_url: "https://github.com/octocat",
          public_repos: 3,
        });
      }
      if (url.includes("/repos")) return jsonResponse([]);
      if (url.includes("/events/public")) return jsonResponse([]);
      if (url.endsWith("/graphql")) {
        return jsonResponse({ message: "GraphQL failed" }, 502);
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const client = createGitHubClient({
      token: "secret-pat",
      fetchImpl: fetchMock,
    });
    const bundle = await client.fetchUserActivity("octocat");

    expect(bundle.calendar).toBeNull();
    warnSpy.mockRestore();
  });

  it("throws 404 NOT_FOUND, 503 GITHUB_RATE_LIMITED, and 502 UPSTREAM_ERROR on timeouts", async () => {
    const client404 = createGitHubClient({
      fetchImpl: vi.fn(async () => jsonResponse({ message: "Not Found" }, 404)),
    });
    await expect(client404.fetchUserActivity("ghost-user")).rejects.toMatchObject({
      statusCode: 404,
      code: "NOT_FOUND",
    });

    const resetEpoch = Math.floor(Date.now() / 1000) + 120;
    const client403 = createGitHubClient({
      fetchImpl: vi.fn(async () =>
        jsonResponse({ message: "API rate limit exceeded" }, 403, {
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": String(resetEpoch),
        })
      ),
    });
    await expect(client403.fetchUserActivity("torvalds")).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof AppError &&
        err.statusCode === 503 &&
        err.code === "GITHUB_RATE_LIMITED" &&
        typeof err.retryAfterSeconds === "number" &&
        err.retryAfterSeconds > 0
    );

    const clientTimeout = createGitHubClient({
      fetchImpl: vi.fn(async () => {
        const abortErr = new Error("Aborted");
        abortErr.name = "TimeoutError";
        throw abortErr;
      }),
    });
    await expect(clientTimeout.fetchUserActivity("torvalds")).rejects.toMatchObject({
      statusCode: 502,
      code: "UPSTREAM_ERROR",
    });
  });

  it("handles empty repositories (409 on /commits) gracefully in Repo Mode", async () => {
    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.endsWith("/repos/user/empty-repo")) {
        return jsonResponse({
          name: "empty-repo",
          full_name: "user/empty-repo",
          html_url: "https://github.com/user/empty-repo",
          stargazers_count: 0,
          forks_count: 0,
          open_issues_count: 0,
          language: null,
        });
      }
      if (url.includes("/commits")) {
        return jsonResponse({ message: "Git Repository is empty." }, 409);
      }
      if (url.includes("/languages")) {
        return jsonResponse({});
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const client = createGitHubClient({ fetchImpl: fetchMock });
    const bundle = await client.fetchRepoActivity("user", "empty-repo");
    expect(bundle.commits).toEqual([]);
    expect(bundle.languages).toEqual({});
  });
});
