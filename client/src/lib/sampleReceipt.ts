import type { ReceiptData } from "@commitreceipt/shared";

export const SAMPLE_RECEIPT: ReceiptData = {
  mode: "user",
  receiptNumber: "CR-8F4A",
  generatedAt: "2026-12-07T23:42:00.000Z",
  cached: false,
  isSample: true,
  dataSourceMode: "graphql+rest",
  dataScopeNote: "SAMPLE PREVIEW · ENTER YOUR HANDLE ABOVE",
  subject: {
    displayName: "Linus Torvalds",
    handle: "@torvalds",
    slug: "torvalds",
    profileUrl: "https://github.com/torvalds",
  },
  metrics: [
    {
      key: "publicRepos",
      label: "PUBLIC REPOS",
      displayValue: "11",
      numericValue: 11,
    },
    {
      key: "starsEarned",
      label: "STARS EARNED",
      displayValue: "184,200",
      numericValue: 184200,
    },
    {
      key: "topLanguage",
      label: "TOP LANGUAGE",
      displayValue: "C",
      numericValue: null,
    },
    {
      key: "commits",
      label: "COMMITS (12MO)",
      displayValue: "3,142",
      numericValue: 3142,
    },
    {
      key: "afterMidnight",
      label: "AFTER MIDNIGHT (00-05)",
      displayValue: "14",
      numericValue: 14,
    },
    {
      key: "weekendCommits",
      label: "WEEKEND COMMITS",
      displayValue: "89",
      numericValue: 89,
    },
    {
      key: "longestStreak",
      label: "LONGEST STREAK",
      displayValue: "47 DAYS",
      numericValue: 47,
    },
    {
      key: "estimatedCoffees",
      label: "EST. COFFEES",
      displayValue: "1,117 CUPS",
      numericValue: 1117,
    },
  ],
  totals: {
    subtotalHours: 1436,
    subtotalDisplay: "1,436 HRS",
    taxLabel: "IMPOSTER SYNDROME TAX",
    taxDisplay: "100%",
    totalMrrDisplay: "$0.00",
  },
  diagnosis: "ACCIDENTAL OPEN-SOURCE CELEBRITY",
  barcodeCode: "04 2026 8491 0000 0000",
  shareSummary:
    "My GitHub CommitReceipt: 3,142 commits, 14 after midnight, 1,117 coffees, and $0.00 MRR.",
};
