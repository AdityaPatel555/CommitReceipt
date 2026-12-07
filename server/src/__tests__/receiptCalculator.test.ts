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
    // - In tzOffset -330 (nearest-hour bucket -5 -> -300 min): Tuesday 00:30 local -> AFTER MIDNIGHT!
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

  it("produces identical User Mode and Repo Mode timezone metrics within the same nearest-hour bucket", () => {
    // 2026-12-04 is Friday, 2026-12-06 is Sunday, 2026-12-07 is Monday:
    // At 18:45Z:
    // - Under bucket -5 (-300 & -330 -> +5h): 23:45 same local day (not after midnight)
    // - Under bucket -6 (-360 -> +6h): 00:45 next local day (after midnight & shifts day boundary)
    const userBundle: GitHubUserBundle = {
      profile: {
        login: "bucket-user",
        name: "Bucket User",
        type: "User",
        html_url: "https://github.com/bucket-user",
        public_repos: 2,
      },
      repos: [{ name: "repo", fork: false, stargazers_count: 5, language: "TypeScript" }],
      events: [
        {
          type: "PushEvent",
          created_at: "2026-12-04T18:45:00Z", // Fri 23:45 (+5) vs Sat 00:45 (+6)
          payload: { size: 2 },
        },
        {
          type: "PushEvent",
          created_at: "2026-12-05T18:45:00Z", // Sat 23:45 (+5) vs Sun 00:45 (+6)
          payload: { size: 3 },
        },
        {
          type: "PushEvent",
          created_at: "2026-12-06T18:45:00Z", // Sun 23:45 (+5) vs Mon 00:45 (+6)
          payload: { size: 4 },
        },
        {
          type: "PushEvent",
          created_at: "2026-12-07T19:15:00Z", // Mon 00:15 next day (Tue Dec 8) (+5)
          payload: { size: 1 },
        },
      ],
      calendar: null,
    };

    const userMinus300 = calculateUserReceipt(userBundle, -300, FIXED_NOW);
    const userMinus330 = calculateUserReceipt(userBundle, -330, FIXED_NOW);
    const userMinus360 = calculateUserReceipt(userBundle, -360, FIXED_NOW);

    expect(userMinus330).toEqual(userMinus300);
    const u300 = Object.fromEntries(userMinus300.metrics.map((m) => [m.key, m.numericValue]));
    const u360 = Object.fromEntries(userMinus360.metrics.map((m) => [m.key, m.numericValue]));
    // +5h: only 19:15Z (Dec 8 00:15) is after midnight; Sat & Sun 18:45Z are weekend (3+4=7); Dec 4,5,6 are 3-day streak
    expect(u300.afterMidnight).toBe(1);
    expect(u300.weekendCommits).toBe(7);
    expect(u300.longestStreak).toBe(3);
    // +6h: all four are 00:15-01:15 after midnight (2+3+4+1=10); Fri & Sat 18:45Z become Sat & Sun (2+3=5); Dec 5,6,7,8 are 4-day streak
    expect(u360.afterMidnight).toBe(10);
    expect(u360.weekendCommits).toBe(5);
    expect(u360.longestStreak).toBe(4);

    // Same boundary commits in Repo Mode
    const repoBundle: GitHubRepoBundle = {
      repo: {
        name: "demo",
        full_name: "acme/demo",
        html_url: "https://github.com/acme/demo",
        stargazers_count: 10,
        forks_count: 2,
        open_issues_count: 1,
        language: "TypeScript",
      },
      commits: userBundle.events.map((event, idx) => ({
        sha: `sha-${idx}`,
        commit: { author: { date: event.created_at } },
      })),
      languages: { TypeScript: 1000 },
    };

    const repoMinus300 = calculateRepoReceipt(repoBundle, -300, FIXED_NOW);
    const repoMinus330 = calculateRepoReceipt(repoBundle, -330, FIXED_NOW);
    const repoMinus360 = calculateRepoReceipt(repoBundle, -360, FIXED_NOW);

    expect(repoMinus330).toEqual(repoMinus300);
    const r300 = Object.fromEntries(repoMinus300.metrics.map((m) => [m.key, m.numericValue]));
    const r360 = Object.fromEntries(repoMinus360.metrics.map((m) => [m.key, m.numericValue]));
    expect(r300.afterMidnight).toBe(1);
    expect(r300.weekendCommits).toBe(2);
    expect(r300.longestStreak).toBe(3);
    expect(r360.afterMidnight).toBe(4);
    expect(r360.weekendCommits).toBe(2);
    expect(r360.longestStreak).toBe(4);
  });

  it("normalizes positive timezone offsets consistently across User Mode and Repo Mode", () => {
    // 2026-12-06T06:30:00Z is Sunday 06:30 UTC:
    // - Bucket +5 (300 & 329 -> -5h): Sunday 01:30 local (after midnight + weekend)
    // - Bucket +6 (330 & 360 -> -6h): Sunday 00:30 local (after midnight + weekend)
    // - Bucket +7 (420 -> -7h): Saturday 23:30 local (NOT after midnight + weekend)
    const userBundle: GitHubUserBundle = {
      profile: {
        login: "pos-tz",
        name: "Pos Tz",
        type: "User",
        html_url: "https://github.com/pos-tz",
        public_repos: 1,
      },
      repos: [],
      events: [
        {
          type: "PushEvent",
          created_at: "2026-12-06T06:30:00Z",
          payload: { size: 3 },
        },
      ],
      calendar: null,
    };
    const repoBundle: GitHubRepoBundle = {
      repo: {
        name: "pos",
        full_name: "acme/pos",
        html_url: "https://github.com/acme/pos",
        stargazers_count: 1,
        forks_count: 0,
        open_issues_count: 0,
        language: "Go",
      },
      commits: [{ sha: "sha-1", commit: { author: { date: "2026-12-06T06:30:00Z" } } }],
      languages: { Go: 100 },
    };

    expect(calculateUserReceipt(userBundle, 329, FIXED_NOW)).toEqual(
      calculateUserReceipt(userBundle, 300, FIXED_NOW)
    );
    expect(calculateUserReceipt(userBundle, 330, FIXED_NOW)).toEqual(
      calculateUserReceipt(userBundle, 360, FIXED_NOW)
    );
    expect(calculateRepoReceipt(repoBundle, 329, FIXED_NOW)).toEqual(
      calculateRepoReceipt(repoBundle, 300, FIXED_NOW)
    );
    expect(calculateRepoReceipt(repoBundle, 330, FIXED_NOW)).toEqual(
      calculateRepoReceipt(repoBundle, 360, FIXED_NOW)
    );

    const user420 = calculateUserReceipt(userBundle, 420, FIXED_NOW);
    const repo420 = calculateRepoReceipt(repoBundle, 420, FIXED_NOW);
    expect(
      user420.metrics.find((m) => m.key === "afterMidnight")?.numericValue
    ).toBe(0);
    expect(
      repo420.metrics.find((m) => m.key === "afterMidnight")?.numericValue
    ).toBe(0);
  });

  it("includes accurate data-scope and timezone-bucketing disclosures for User and Repo modes", () => {
    const baseUser: GitHubUserBundle = {
      profile: {
        login: "scope-user",
        name: "Scope User",
        type: "User",
        html_url: "https://github.com/scope-user",
        public_repos: 5,
      },
      repos: [],
      events: [],
      calendar: null,
    };

    const restOnlyReceipt = calculateUserReceipt(baseUser, 0, FIXED_NOW);
    expect(restOnlyReceipt.dataScopeNote).toContain("100 RECENTLY UPDATED PUBLIC REPOS");
    expect(restOnlyReceipt.dataScopeNote).toContain("RECENT REST EVENT HISTORY ONLY");
    expect(restOnlyReceipt.dataScopeNote).toContain("NEAREST-HOUR TIMEZONE BUCKETS");
    expect(restOnlyReceipt.dataScopeNote).not.toContain("LIFETIME");

    const graphqlReceipt = calculateUserReceipt(
      {
        ...baseUser,
        calendar: { totalContributions: 10, weeks: [] },
      },
      0,
      FIXED_NOW
    );
    expect(graphqlReceipt.dataScopeNote).toContain("100 RECENTLY UPDATED PUBLIC REPOS");
    expect(graphqlReceipt.dataScopeNote).toContain("12MO GRAPHQL CALENDAR + RECENT REST EVENTS");
    expect(graphqlReceipt.dataScopeNote).toContain("NEAREST-HOUR TIMEZONE BUCKETS");

    const repoReceipt = calculateRepoReceipt(
      {
        repo: {
          name: "scope",
          full_name: "acme/scope",
          html_url: "https://github.com/acme/scope",
          stargazers_count: 1,
          forks_count: 0,
          open_issues_count: 0,
          language: "TypeScript",
        },
        commits: [],
        languages: {},
      },
      0,
      FIXED_NOW
    );
    expect(repoReceipt.dataScopeNote).toContain("PUBLIC REPO DATA");
    expect(repoReceipt.dataScopeNote).toContain("LAST 100 COMMITS");
    expect(repoReceipt.dataScopeNote).toContain("NEAREST-HOUR TIMEZONE BUCKETS");
  });
});
