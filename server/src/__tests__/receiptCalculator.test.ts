import { describe, expect, it } from "vitest";
import {
  calculateRepoReceipt,
  calculateUserReceipt,
} from "../services/receiptCalculator.js";
import type {
  GitHubRepoBundle,
  GitHubUserBundle,
} from "../services/githubClient.js";

const FIXED_NOW = new Date("2026-12-07T18:30:00.000Z");

describe("receiptCalculator", () => {
  it("computes GraphQL-enriched User Mode metrics and selects high-star diagnosis", () => {
    const bundle: GitHubUserBundle = {
      profile: {
        login: "torvalds",
        name: "Linus Torvalds",
        type: "User",
        html_url: "https://github.com/torvalds",
        public_repos: 11,
      },
      repos: [
        { name: "linux", fork: false, stargazers_count: 184_200, language: "C" },
        { name: "forked", fork: true, stargazers_count: 999_999, language: "Java" },
      ],
      events: [
        {
          type: "PushEvent",
          created_at: "2026-12-07T02:30:00Z", // Monday 02:30 UTC (after midnight)
          payload: { size: 2 },
        },
        {
          type: "PushEvent",
          created_at: "2026-12-07T15:00:00Z", // Monday 15:00 UTC (daytime weekday)
          payload: { size: 15 },
        },
        {
          type: "PushEvent",
          created_at: "2026-12-06T14:00:00Z", // Sunday 14:00 UTC (weekend)
          payload: { size: 3 },
        },
      ],
      calendar: {
        totalContributions: 3142,
        weeks: [
          {
            contributionDays: [
              { contributionCount: 3, date: "2026-12-01" },
              { contributionCount: 2, date: "2026-12-02" },
              { contributionCount: 4, date: "2026-12-03" },
              { contributionCount: 0, date: "2026-12-04" },
              { contributionCount: 1, date: "2026-12-05" },
            ],
          },
        ],
      },
    };

    const receipt = calculateUserReceipt(bundle, 0, FIXED_NOW);

    expect(receipt.mode).toBe("user");
    expect(receipt.dataSourceMode).toBe("graphql+rest");
    expect(receipt.totals.totalMrrDisplay).toBe("$0.00");
    expect(receipt.diagnosis).toBe("ACCIDENTAL OPEN-SOURCE CELEBRITY");

    const byKey = Object.fromEntries(
      receipt.metrics.map((m) => [m.key, m])
    );
    expect(byKey.starsEarned.numericValue).toBe(184_200);
    expect(byKey.topLanguage.displayValue).toBe("C");
    expect(byKey.commits.label).toBe("COMMITS (12MO)");
    expect(byKey.commits.numericValue).toBe(3142);
    expect(byKey.afterMidnight.numericValue).toBe(2);
    expect(byKey.weekendCommits.numericValue).toBe(3);
    expect(byKey.longestStreak.displayValue).toBe("3 DAYS");
    expect(receipt.receiptNumber).toMatch(/^CR-[0-9A-F]{4}$/);
    expect(receipt.barcodeCode).toMatch(/^04 2026 \d{4} 0000 0000$/);
  });

  it("covers streak, serial repo starter, and default diagnoses", () => {
    const streakBundle: GitHubUserBundle = {
      profile: {
        login: "streaker",
        name: "Streaker",
        type: "User",
        html_url: "https://github.com/streaker",
        public_repos: 5,
      },
      repos: [{ name: "a", fork: false, stargazers_count: 10, language: "Go" }],
      events: Array.from({ length: 10 }, (_, i) => ({
        type: "PushEvent",
        created_at: `2026-12-0${(i % 5) + 1}T14:00:00Z`,
        payload: { size: 2 },
      })),
      calendar: {
        totalContributions: 120,
        weeks: [
          {
            contributionDays: Array.from({ length: 30 }, (_, i) => {
              const date = new Date(Date.UTC(2026, 10, 1 + i))
                .toISOString()
                .slice(0, 10);
              return { contributionCount: 1, date };
            }),
          },
        ],
      },
    };
    expect(calculateUserReceipt(streakBundle, 0, FIXED_NOW).diagnosis).toBe(
      "GREEN-SQUARE ADDICT (SEND HELP)"
    );

    const starterBundle: GitHubUserBundle = {
      ...streakBundle,
      profile: { ...streakBundle.profile, public_repos: 42 },
      calendar: null,
    };
    expect(calculateUserReceipt(starterBundle, 0, FIXED_NOW).diagnosis).toBe(
      "SERIAL SIDE-PROJECT STARTER"
    );

    const defaultBundle: GitHubUserBundle = {
      ...streakBundle,
      calendar: null,
    };
    expect(calculateUserReceipt(defaultBundle, 0, FIXED_NOW).diagnosis).toBe(
      "SHIPPING AT 2AM FOR $0.00 MRR"
    );
  });

  it("handles zero-repo, zero-commit profiles without NaN or undefined", () => {
    const emptyBundle: GitHubUserBundle = {
      profile: {
        login: "lurker",
        name: null,
        type: "User",
        html_url: "https://github.com/lurker",
        public_repos: 0,
      },
      repos: [],
      events: [],
      calendar: null,
    };

    const receipt = calculateUserReceipt(emptyBundle, 0, FIXED_NOW);

    expect(receipt.diagnosis).toBe("PROFESSIONAL LURKER (ZERO PUBLIC CRIMES)");
    expect(receipt.dataSourceMode).toBe("rest-only");
    expect(receipt.totals.subtotalHours).toBe(0);
    expect(receipt.totals.totalMrrDisplay).toBe("$0.00");
    for (const metric of receipt.metrics) {
      expect(metric.displayValue).not.toContain("NaN");
      expect(metric.displayValue).not.toContain("undefined");
    }
  });

  it("handles fork-only profiles and stealth zero-commit profiles gracefully", () => {
    const forkOnlyBundle: GitHubUserBundle = {
      profile: {
        login: "stealth",
        name: "Stealth Dev",
        type: "User",
        html_url: "https://github.com/stealth",
        public_repos: 2,
      },
      repos: [
        { name: "fork1", fork: true, stargazers_count: 10, language: "Rust" },
      ],
      events: [],
      calendar: null,
    };

    const receipt = calculateUserReceipt(forkOnlyBundle, 0, FIXED_NOW);
    const byKey = Object.fromEntries(receipt.metrics.map((m) => [m.key, m]));
    expect(byKey.starsEarned.numericValue).toBe(10);
    expect(byKey.topLanguage.displayValue).toBe("Rust");
    expect(receipt.diagnosis).toBe("STEALTH MODE OR PRIVATE REPO NINJA");
  });

  it("correctly shifts commit timestamps by negative and positive tzOffset", () => {
    // 2026-12-07T19:30:00Z is Monday 19:30 UTC:
    // - In IST (tzOffset = -330, UTC+5:30): Tuesday 01:00 local -> AFTER MIDNIGHT!
    // - In EST (tzOffset = 300, UTC-5:00): Monday 14:30 local -> NOT after midnight!
    const bundle: GitHubUserBundle = {
      profile: {
        login: "nightowl",
        name: "Night Owl",
        type: "User",
        html_url: "https://github.com/nightowl",
        public_repos: 1,
      },
      repos: [{ name: "app", fork: false, stargazers_count: 1, language: "TypeScript" }],
      events: [
        {
          type: "PushEvent",
          created_at: "2026-12-07T19:30:00Z",
          payload: { size: 12 },
        },
      ],
      calendar: null,
    };

    const istReceipt = calculateUserReceipt(bundle, -330, FIXED_NOW);
    const estReceipt = calculateUserReceipt(bundle, 300, FIXED_NOW);

    const istAfterMidnight = istReceipt.metrics.find(
      (m) => m.key === "afterMidnight"
    )?.numericValue;
    const estAfterMidnight = estReceipt.metrics.find(
      (m) => m.key === "afterMidnight"
    )?.numericValue;

    expect(istAfterMidnight).toBe(12);
    expect(istReceipt.diagnosis).toBe("CERTIFIED NOCTURNAL BUG FACTORY");
    expect(estAfterMidnight).toBe(0);
  });

  it("calculates Repo Mode metrics including 100+ cap and language byte dominance", () => {
    const commits = Array.from({ length: 100 }, (_, i) => ({
      sha: `sha-${i}`,
      commit: {
        author: {
          date: "2026-12-05T15:00:00Z", // Saturday
        },
      },
    }));

    const repoBundle: GitHubRepoBundle = {
      repo: {
        name: "react",
        full_name: "facebook/react",
        html_url: "https://github.com/facebook/react",
        stargazers_count: 230_000,
        forks_count: 47_000,
        open_issues_count: 910,
        language: "JavaScript",
      },
      commits,
      languages: {
        JavaScript: 1_200_000,
        TypeScript: 2_500_000,
      },
    };

    const receipt = calculateRepoReceipt(repoBundle, 0, FIXED_NOW);
    const byKey = Object.fromEntries(receipt.metrics.map((m) => [m.key, m]));

    expect(receipt.mode).toBe("repo");
    expect(receipt.subject.slug).toBe("facebook-react");
    expect(byKey.commits.displayValue).toBe("100+");
    expect(byKey.topLanguage.displayValue).toBe("TypeScript");
    expect(byKey.forks.displayValue).toBe("47,000");
    expect(byKey.openIssues.displayValue).toBe("910");
    expect(byKey.weekendCommits.numericValue).toBe(100);
    expect(receipt.diagnosis).toBe("ALLERGIC TO TOUCHING GRASS");
    expect(receipt.totals.totalMrrDisplay).toBe("$0.00");
  });
});
