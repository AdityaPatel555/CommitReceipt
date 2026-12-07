import { AppError } from "../utils/errors.js";

export interface GitHubUserProfile {
  login: string;
  name: string | null;
  type: string;
  html_url: string;
  public_repos: number;
}

export interface GitHubRepoSummary {
  name: string;
  fork: boolean;
  stargazers_count: number;
  language: string | null;
}

export interface GitHubPublicEvent {
  type: string;
  created_at: string;
  payload?: {
    size?: number;
    commits?: Array<unknown>;
  };
}

export interface GitHubContributionDay {
  contributionCount: number;
  date: string;
}

export interface GitHubContributionCalendar {
  totalContributions: number;
  weeks: Array<{
    contributionDays: GitHubContributionDay[];
  }>;
}

export interface GitHubRepoDetails {
  name: string;
  full_name: string;
  html_url: string;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  language: string | null;
}

export interface GitHubRepoCommit {
  sha: string;
  commit: {
    author?: {
      date?: string;
    } | null;
    committer?: {
      date?: string;
    } | null;
  };
}

export type GitHubLanguageMap = Record<string, number>;

export interface GitHubUserBundle {
  profile: GitHubUserProfile;
  repos: GitHubRepoSummary[];
  events: GitHubPublicEvent[];
  calendar: GitHubContributionCalendar | null;
}

export interface GitHubRepoBundle {
  repo: GitHubRepoDetails;
  commits: GitHubRepoCommit[];
  languages: GitHubLanguageMap;
}

export interface GitHubClient {
  fetchUserActivity(username: string): Promise<GitHubUserBundle>;
  fetchRepoActivity(owner: string, repo: string): Promise<GitHubRepoBundle>;
}

export interface CreateGitHubClientOptions {
  token?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

const GITHUB_API_BASE = "https://api.github.com";
const DEFAULT_TIMEOUT_MS = 8_000;

const CONTRIBUTION_CALENDAR_QUERY = `
  query ($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              contributionCount
              date
            }
          }
        }
      }
    }
  }
`;

function parseRetryAfterSeconds(response: Response): number {
  const retryAfterHeader = response.headers.get("retry-after");
  if (retryAfterHeader && /^\d+$/.test(retryAfterHeader.trim())) {
    return Math.max(1, Number(retryAfterHeader.trim()));
  }

  const resetHeader = response.headers.get("x-ratelimit-reset");
  if (resetHeader && /^\d+$/.test(resetHeader.trim())) {
    const resetEpochSeconds = Number(resetHeader.trim());
    const nowSeconds = Math.floor(Date.now() / 1000);
    return Math.max(1, resetEpochSeconds - nowSeconds);
  }

  return 60;
}

function isTimeoutError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  return error.name === "AbortError" || error.name === "TimeoutError";
}

export function createGitHubClient(
  options: CreateGitHubClientOptions = {}
): GitHubClient {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const token = options.token?.trim() ? options.token.trim() : undefined;

  function buildHeaders(extraHeaders?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "CommitReceipt-App",
      "X-GitHub-Api-Version": "2022-11-28",
      ...extraHeaders,
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return headers;
  }

  async function requestJson<T>(
    url: string,
    notFoundMessage: string,
    init?: RequestInit & { allowEmptyRepoConflict?: boolean }
  ): Promise<T> {
    let response: Response;
    try {
      response = await fetchImpl(url, {
        ...init,
        headers: buildHeaders(
          init?.headers as Record<string, string> | undefined
        ),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      if (isTimeoutError(error)) {
        throw new AppError(
          502,
          "UPSTREAM_ERROR",
          "GitHub took too long to answer our receipt printer. Give it another shot in a few seconds."
        );
      }
      throw new AppError(
        502,
        "UPSTREAM_ERROR",
        "Could not reach GitHub right now. Please try again in a few seconds."
      );
    }

    if (response.status === 409 && init?.allowEmptyRepoConflict) {
      return [] as unknown as T;
    }

    if (!response.ok) {
      if (response.status === 404) {
        throw new AppError(404, "NOT_FOUND", notFoundMessage);
      }

      if (response.status === 403 || response.status === 429) {
        const remaining = response.headers.get("x-ratelimit-remaining");
        const retryAfter = response.headers.get("retry-after");
        const bodyText = await response.text().catch(() => "");
        const looksRateLimited =
          response.status === 429 ||
          remaining === "0" ||
          Boolean(retryAfter) ||
          bodyText.toLowerCase().includes("rate limit");

        if (looksRateLimited) {
          const retryAfterSeconds = parseRetryAfterSeconds(response);
          throw new AppError(
            503,
            "GITHUB_RATE_LIMITED",
            "Our GitHub receipt printer ran out of thermal paper (GitHub API limit reached). Try again shortly.",
            retryAfterSeconds
          );
        }

        throw new AppError(
          502,
          "UPSTREAM_ERROR",
          "GitHub refused the upstream request. Please try again shortly."
        );
      }

      throw new AppError(
        502,
        "UPSTREAM_ERROR",
        "GitHub returned an unexpected upstream error. Please try again in a few seconds."
      );
    }

    try {
      return (await response.json()) as T;
    } catch {
      throw new AppError(
        502,
        "UPSTREAM_ERROR",
        "GitHub returned malformed JSON. Please try again shortly."
      );
    }
  }

  async function fetchContributionCalendar(
    username: string
  ): Promise<GitHubContributionCalendar | null> {
    if (!token) {
      return null;
    }

    try {
      const response = await fetchImpl(`${GITHUB_API_BASE}/graphql`, {
        method: "POST",
        headers: buildHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          query: CONTRIBUTION_CALENDAR_QUERY,
          variables: { login: username },
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (!response.ok) {
        console.warn(
          JSON.stringify({
            event: "github_graphql_fallback",
            statusCode: response.status,
          })
        );
        return null;
      }

      const payload = (await response.json()) as {
        data?: {
          user?: {
            contributionsCollection?: {
              contributionCalendar?: GitHubContributionCalendar;
            };
          } | null;
        };
        errors?: Array<unknown>;
      };

      if (payload.errors?.length || !payload.data?.user) {
        return null;
      }

      return (
        payload.data.user.contributionsCollection?.contributionCalendar ?? null
      );
    } catch {
      console.warn(
        JSON.stringify({
          event: "github_graphql_fallback",
          reason: "request_failed",
        })
      );
      return null;
    }
  }

  return {
    async fetchUserActivity(username: string): Promise<GitHubUserBundle> {
      const encoded = encodeURIComponent(username);
      const notFoundMsg = `GitHub user '@${username}' does not exist (or deleted their account after a bad deploy).`;

      const [profileRes, reposRes, eventsRes, calendarRes] =
        await Promise.allSettled([
          requestJson<GitHubUserProfile>(
            `${GITHUB_API_BASE}/users/${encoded}`,
            notFoundMsg
          ),
          requestJson<GitHubRepoSummary[]>(
            `${GITHUB_API_BASE}/users/${encoded}/repos?per_page=100&sort=updated&type=owner`,
            notFoundMsg
          ),
          requestJson<GitHubPublicEvent[]>(
            `${GITHUB_API_BASE}/users/${encoded}/events/public?per_page=100&page=1`,
            notFoundMsg
          ),
          fetchContributionCalendar(username),
        ]);

      if (profileRes.status === "rejected") {
        throw profileRes.reason;
      }

      if (
        reposRes.status === "rejected" &&
        reposRes.reason instanceof AppError &&
        reposRes.reason.code === "GITHUB_RATE_LIMITED"
      ) {
        throw reposRes.reason;
      }

      if (
        eventsRes.status === "rejected" &&
        eventsRes.reason instanceof AppError &&
        eventsRes.reason.code === "GITHUB_RATE_LIMITED"
      ) {
        throw eventsRes.reason;
      }

      const repos = reposRes.status === "fulfilled" ? reposRes.value : [];
      const page1Events =
        eventsRes.status === "fulfilled" ? eventsRes.value : [];

      let events = page1Events;
      if (page1Events.length === 100) {
        try {
          const page2Events = await requestJson<GitHubPublicEvent[]>(
            `${GITHUB_API_BASE}/users/${encoded}/events/public?per_page=100&page=2`,
            notFoundMsg
          );
          events = [...page1Events, ...page2Events];
        } catch (error) {
          if (
            error instanceof AppError &&
            error.code === "GITHUB_RATE_LIMITED"
          ) {
            throw error;
          }
          // Non-fatal fallback: keep page 1 events
        }
      }

      const calendar =
        calendarRes.status === "fulfilled" ? calendarRes.value : null;

      return {
        profile: profileRes.value,
        repos,
        events,
        calendar,
      };
    },

    async fetchRepoActivity(
      owner: string,
      repo: string
    ): Promise<GitHubRepoBundle> {
      const encodedOwner = encodeURIComponent(owner);
      const encodedRepo = encodeURIComponent(repo);
      const notFoundMsg = `GitHub repository '${owner}/${repo}' could not be found (or it is private).`;

      const [repoRes, commitsRes, languagesRes] = await Promise.allSettled([
        requestJson<GitHubRepoDetails>(
          `${GITHUB_API_BASE}/repos/${encodedOwner}/${encodedRepo}`,
          notFoundMsg
        ),
        requestJson<GitHubRepoCommit[]>(
          `${GITHUB_API_BASE}/repos/${encodedOwner}/${encodedRepo}/commits?per_page=100`,
          notFoundMsg,
          { allowEmptyRepoConflict: true }
        ),
        requestJson<GitHubLanguageMap>(
          `${GITHUB_API_BASE}/repos/${encodedOwner}/${encodedRepo}/languages`,
          notFoundMsg
        ),
      ]);

      if (repoRes.status === "rejected") {
        throw repoRes.reason;
      }

      if (
        commitsRes.status === "rejected" &&
        commitsRes.reason instanceof AppError &&
        commitsRes.reason.code === "GITHUB_RATE_LIMITED"
      ) {
        throw commitsRes.reason;
      }

      if (
        languagesRes.status === "rejected" &&
        languagesRes.reason instanceof AppError &&
        languagesRes.reason.code === "GITHUB_RATE_LIMITED"
      ) {
        throw languagesRes.reason;
      }

      return {
        repo: repoRes.value,
        commits: commitsRes.status === "fulfilled" ? commitsRes.value : [],
        languages:
          languagesRes.status === "fulfilled" ? languagesRes.value : {},
      };
    },
  };
}
