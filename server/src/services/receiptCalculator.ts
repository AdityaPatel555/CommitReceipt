import type {
  DataSourceMode,
  ReceiptData,
  ReceiptMetricItem,
} from "@commitreceipt/shared";
import { selectDiagnosis } from "../utils/diagnosisEngine.js";
import { getCanonicalTimezoneOffsetMinutes } from "./cacheService.js";
import type {
  GitHubContributionCalendar,
  GitHubLanguageMap,
  GitHubPublicEvent,
  GitHubRepoBundle,
  GitHubRepoSummary,
  GitHubUserBundle,
} from "./githubClient.js";

const NUMBER_FORMAT = new Intl.NumberFormat("en-US");

function formatInt(value: number): string {
  return NUMBER_FORMAT.format(Math.max(0, Math.round(value)));
}

function fnv1aHash(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function generateReceiptNumber(seed: string): string {
  const hash = fnv1aHash(seed.toLowerCase());
  const hex = (hash & 0xffff).toString(16).toUpperCase().padStart(4, "0");
  return `CR-${hex}`;
}

export function generateBarcodeCode(seed: string, date: Date): string {
  const hash = fnv1aHash(`${seed.toLowerCase()}:barcode`);
  const digits = String(hash % 10_000).padStart(4, "0");
  const year = date.getUTCFullYear();
  return `04 ${year} ${digits} 0000 0000`;
}

interface LocalTimeParts {
  hour: number;
  dayOfWeek: number;
  dateKey: string;
}

export function toLocalTimeParts(
  isoTimestamp: string | undefined,
  tzOffsetMinutes: number
): LocalTimeParts | null {
  if (!isoTimestamp) {
    return null;
  }
  const utcMs = Date.parse(isoTimestamp);
  if (Number.isNaN(utcMs)) {
    return null;
  }

  const localDate = new Date(utcMs - tzOffsetMinutes * 60_000);
  return {
    hour: localDate.getUTCHours(),
    dayOfWeek: localDate.getUTCDay(),
    dateKey: localDate.toISOString().slice(0, 10),
  };
}

function parseUtcDayNumber(dateKey: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

export function calculateLongestStreakFromDates(dateKeys: Iterable<string>): number {
  const uniqueDays = new Set<number>();
  for (const key of dateKeys) {
    const dayNum = parseUtcDayNumber(key);
    if (dayNum !== null) {
      uniqueDays.add(dayNum);
    }
  }

  if (uniqueDays.size === 0) {
    return 0;
  }

  const sortedDays = Array.from(uniqueDays).sort((a, b) => a - b);
  let longest = 1;
  let current = 1;

  for (let i = 1; i < sortedDays.length; i += 1) {
    if (sortedDays[i] === sortedDays[i - 1] + 1) {
      current += 1;
      if (current > longest) {
        longest = current;
      }
    } else {
      current = 1;
    }
  }

  return longest;
}

export function calculateLongestStreakFromCalendar(
  calendar: GitHubContributionCalendar
): number {
  const days = calendar.weeks
    .flatMap((week) => week.contributionDays)
    .map((day) => ({
      dayNum: parseUtcDayNumber(day.date),
      count: day.contributionCount,
    }))
    .filter(
      (item): item is { dayNum: number; count: number } => item.dayNum !== null
    )
    .sort((a, b) => a.dayNum - b.dayNum);

  let longest = 0;
  let current = 0;
  let prevDayNum: number | null = null;

  for (const day of days) {
    if (day.count > 0) {
      if (prevDayNum !== null && day.dayNum === prevDayNum + 1) {
        current += 1;
      } else {
        current = 1;
      }
      if (current > longest) {
        longest = current;
      }
      prevDayNum = day.dayNum;
    } else {
      current = 0;
      prevDayNum = day.dayNum;
    }
  }

  return longest;
}

export function pickTopLanguageFromRepos(repos: GitHubRepoSummary[]): string {
  const stats = new Map<string, { count: number; stars: number }>();

  for (const repo of repos) {
    if (!repo.language) {
      continue;
    }
    const prev = stats.get(repo.language) ?? { count: 0, stars: 0 };
    stats.set(repo.language, {
      count: prev.count + 1,
      stars: prev.stars + repo.stargazers_count,
    });
  }

  if (stats.size === 0) {
    return "NONE";
  }

  const sorted = Array.from(stats.entries()).sort((a, b) => {
    if (b[1].count !== a[1].count) {
      return b[1].count - a[1].count;
    }
    if (b[1].stars !== a[1].stars) {
      return b[1].stars - a[1].stars;
    }
    return a[0].localeCompare(b[0]);
  });

  return sorted[0][0];
}

export function pickTopLanguageFromBytes(
  languages: GitHubLanguageMap,
  fallbackLanguage: string | null
): string {
  const entries = Object.entries(languages).filter(([, bytes]) => bytes > 0);
  if (entries.length === 0) {
    return fallbackLanguage || "NONE";
  }
  entries.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return entries[0][0];
}

function getPushCommitCount(event: GitHubPublicEvent): number {
  if (typeof event.payload?.size === "number") {
    return Math.max(0, event.payload.size);
  }
  if (Array.isArray(event.payload?.commits)) {
    return event.payload.commits.length;
  }
  return 1;
}

function formatUnit(value: number, singular: string, plural: string): string {
  return `${formatInt(value)} ${value === 1 ? singular : plural}`;
}

export function calculateUserReceipt(
  bundle: GitHubUserBundle,
  tzOffsetMinutes: number,
  now: Date = new Date()
): ReceiptData {
  const canonicalTzOffsetMinutes =
    getCanonicalTimezoneOffsetMinutes(tzOffsetMinutes);
  const nonForkRepos = bundle.repos.filter((repo) => !repo.fork);
  const primaryRepos = nonForkRepos.length > 0 ? nonForkRepos : bundle.repos;

  const publicRepos = Math.max(0, bundle.profile.public_repos);
  const starsEarned = primaryRepos.reduce(
    (sum, repo) => sum + Math.max(0, repo.stargazers_count),
    0
  );
  const topLanguage = pickTopLanguageFromRepos(primaryRepos);

  let recentPushCommits = 0;
  let afterMidnight = 0;
  let weekendCommits = 0;
  const eventDateKeys: string[] = [];

  for (const event of bundle.events) {
    const localParts = toLocalTimeParts(
      event.created_at,
      canonicalTzOffsetMinutes
    );
    if (localParts) {
      eventDateKeys.push(localParts.dateKey);
    }

    if (event.type !== "PushEvent") {
      continue;
    }

    const rawCommits = getPushCommitCount(event);
    const cappedCommits = Math.min(rawCommits, 20);
    recentPushCommits += rawCommits;

    if (localParts) {
      if (localParts.hour >= 0 && localParts.hour <= 4) {
        afterMidnight += cappedCommits;
      }
      if (localParts.dayOfWeek === 0 || localParts.dayOfWeek === 6) {
        weekendCommits += cappedCommits;
      }
    }
  }

  const hasCalendar = bundle.calendar !== null;
  const dataSourceMode: DataSourceMode = hasCalendar
    ? "graphql+rest"
    : "rest-only";
  const commits = hasCalendar
    ? Math.max(0, bundle.calendar!.totalContributions)
    : recentPushCommits;
  const commitsLabel = hasCalendar ? "COMMITS (12MO)" : "RECENT COMMITS";
  const longestStreak = hasCalendar
    ? calculateLongestStreakFromCalendar(bundle.calendar!)
    : calculateLongestStreakFromDates(eventDateKeys);

  const estimatedCoffees =
    commits === 0
      ? 1
      : Math.max(1, Math.round(commits * 0.35 + afterMidnight * 1.25));
  const subtotalHours =
    commits === 0
      ? 0
      : Math.max(1, Math.round(commits * 0.45 + publicRepos * 2));

  const diagnosis = selectDiagnosis({
    commits,
    recentCommitsForRatio: recentPushCommits,
    publicRepos,
    stars: starsEarned,
    afterMidnight,
    weekendCommits,
    longestStreak,
  });

  const handle = `@${bundle.profile.login}`;
  const slug = bundle.profile.login;

  const metrics: ReceiptMetricItem[] = [
    {
      key: "publicRepos",
      label: "PUBLIC REPOS",
      displayValue: formatInt(publicRepos),
      numericValue: publicRepos,
    },
    {
      key: "starsEarned",
      label: "STARS EARNED",
      displayValue: formatInt(starsEarned),
      numericValue: starsEarned,
    },
    {
      key: "topLanguage",
      label: "TOP LANGUAGE",
      displayValue: topLanguage,
      numericValue: null,
    },
    {
      key: "commits",
      label: commitsLabel,
      displayValue: formatInt(commits),
      numericValue: commits,
    },
    {
      key: "afterMidnight",
      label: "AFTER MIDNIGHT (00-05)",
      displayValue: formatInt(afterMidnight),
      numericValue: afterMidnight,
    },
    {
      key: "weekendCommits",
      label: "WEEKEND COMMITS",
      displayValue: formatInt(weekendCommits),
      numericValue: weekendCommits,
    },
    {
      key: "longestStreak",
      label: "LONGEST STREAK",
      displayValue: formatUnit(longestStreak, "DAY", "DAYS"),
      numericValue: longestStreak,
    },
    {
      key: "estimatedCoffees",
      label: "EST. COFFEES",
      displayValue: formatUnit(estimatedCoffees, "CUP", "CUPS"),
      numericValue: estimatedCoffees,
    },
  ];

  const dataScopeNote = hasCalendar
    ? "UP TO 100 RECENTLY UPDATED PUBLIC REPOS · 12MO GRAPHQL CALENDAR + RECENT REST EVENTS · LOCAL TIMES USE NEAREST-HOUR TIMEZONE BUCKETS"
    : "UP TO 100 RECENTLY UPDATED PUBLIC REPOS · RECENT REST EVENT HISTORY ONLY · LOCAL TIMES USE NEAREST-HOUR TIMEZONE BUCKETS";

  return {
    mode: "user",
    receiptNumber: generateReceiptNumber(`user:${slug}`),
    generatedAt: now.toISOString(),
    cached: false,
    dataSourceMode,
    dataScopeNote,
    subject: {
      displayName: bundle.profile.name?.trim() || bundle.profile.login,
      handle,
      slug,
      profileUrl: bundle.profile.html_url,
    },
    metrics,
    totals: {
      subtotalHours,
      subtotalDisplay: formatUnit(subtotalHours, "HR", "HRS"),
      taxLabel: "IMPOSTER SYNDROME TAX",
      taxDisplay: "100%",
      totalMrrDisplay: "$0.00",
    },
    diagnosis,
    barcodeCode: generateBarcodeCode(`user:${slug}`, now),
    shareSummary: `My GitHub CommitReceipt: ${formatInt(commits)} commits, ${formatInt(afterMidnight)} after midnight, ${formatInt(estimatedCoffees)} coffees, and $0.00 MRR.`,
  };
}

export function calculateRepoReceipt(
  bundle: GitHubRepoBundle,
  tzOffsetMinutes: number,
  now: Date = new Date()
): ReceiptData {
  const canonicalTzOffsetMinutes =
    getCanonicalTimezoneOffsetMinutes(tzOffsetMinutes);
  const { repo, commits, languages } = bundle;
  const starsEarned = Math.max(0, repo.stargazers_count);
  const forks = Math.max(0, repo.forks_count);
  const openIssues = Math.max(0, repo.open_issues_count);
  const topLanguage = pickTopLanguageFromBytes(languages, repo.language);

  let afterMidnight = 0;
  let weekendCommits = 0;
  const commitDateKeys: string[] = [];

  for (const commit of commits) {
    const timestamp =
      commit.commit.author?.date ?? commit.commit.committer?.date;
    const localParts = toLocalTimeParts(timestamp, canonicalTzOffsetMinutes);
    if (!localParts) {
      continue;
    }

    commitDateKeys.push(localParts.dateKey);
    if (localParts.hour >= 0 && localParts.hour <= 4) {
      afterMidnight += 1;
    }
    if (localParts.dayOfWeek === 0 || localParts.dayOfWeek === 6) {
      weekendCommits += 1;
    }
  }

  const commitCount = commits.length;
  const longestStreak = calculateLongestStreakFromDates(commitDateKeys);
  const estimatedCoffees =
    commitCount === 0
      ? 1
      : Math.max(1, Math.round(commitCount * 0.4 + afterMidnight * 1.5));
  const subtotalHours =
    commitCount === 0
      ? 0
      : Math.max(1, Math.round(commitCount * 0.6 + openIssues * 0.5));

  const diagnosis = selectDiagnosis({
    commits: commitCount,
    recentCommitsForRatio: commitCount,
    publicRepos: 1,
    stars: starsEarned,
    afterMidnight,
    weekendCommits,
    longestStreak,
  });

  const slug = repo.full_name.replace("/", "-");
  const commitsDisplay =
    commitCount === 100 ? "100+" : formatInt(commitCount);

  const metrics: ReceiptMetricItem[] = [
    {
      key: "starsEarned",
      label: "STARS EARNED",
      displayValue: formatInt(starsEarned),
      numericValue: starsEarned,
    },
    {
      key: "forks",
      label: "FORKS",
      displayValue: formatInt(forks),
      numericValue: forks,
    },
    {
      key: "openIssues",
      label: "OPEN ISSUES",
      displayValue: formatInt(openIssues),
      numericValue: openIssues,
    },
    {
      key: "topLanguage",
      label: "TOP LANGUAGE",
      displayValue: topLanguage,
      numericValue: null,
    },
    {
      key: "commits",
      label: "RECENT COMMITS",
      displayValue: commitsDisplay,
      numericValue: commitCount,
    },
    {
      key: "afterMidnight",
      label: "AFTER MIDNIGHT (00-05)",
      displayValue: formatInt(afterMidnight),
      numericValue: afterMidnight,
    },
    {
      key: "weekendCommits",
      label: "WEEKEND COMMITS",
      displayValue: formatInt(weekendCommits),
      numericValue: weekendCommits,
    },
    {
      key: "longestStreak",
      label: "LONGEST STREAK",
      displayValue: formatUnit(longestStreak, "DAY", "DAYS"),
      numericValue: longestStreak,
    },
    {
      key: "estimatedCoffees",
      label: "EST. COFFEES",
      displayValue: formatUnit(estimatedCoffees, "CUP", "CUPS"),
      numericValue: estimatedCoffees,
    },
  ];

  return {
    mode: "repo",
    receiptNumber: generateReceiptNumber(`repo:${repo.full_name}`),
    generatedAt: now.toISOString(),
    cached: false,
    dataSourceMode: "rest-only",
    dataScopeNote:
      "PUBLIC REPO DATA · LAST 100 COMMITS · LOCAL TIMES USE NEAREST-HOUR TIMEZONE BUCKETS",
    subject: {
      displayName: repo.full_name,
      handle: repo.full_name,
      slug,
      profileUrl: repo.html_url,
    },
    metrics,
    totals: {
      subtotalHours,
      subtotalDisplay: formatUnit(subtotalHours, "HR", "HRS"),
      taxLabel: "IMPOSTER SYNDROME TAX",
      taxDisplay: "100%",
      totalMrrDisplay: "$0.00",
    },
    diagnosis,
    barcodeCode: generateBarcodeCode(`repo:${repo.full_name}`, now),
    shareSummary: `${repo.full_name} CommitReceipt: ${formatInt(starsEarned)} stars, ${formatInt(afterMidnight)} after-midnight commits, ${formatInt(estimatedCoffees)} coffees, and $0.00 MRR.`,
  };
}
