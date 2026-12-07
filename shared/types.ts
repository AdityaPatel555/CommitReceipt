export type ReceiptMode = "user" | "repo";

export type DataSourceMode = "graphql+rest" | "rest-only";

export type ReceiptMetricKey =
  | "publicRepos"
  | "starsEarned"
  | "forks"
  | "openIssues"
  | "topLanguage"
  | "commits"
  | "afterMidnight"
  | "weekendCommits"
  | "longestStreak"
  | "estimatedCoffees";

export interface ReceiptMetricItem {
  key: ReceiptMetricKey;
  label: string;
  displayValue: string;
  numericValue: number | null;
}

export interface ReceiptSubject {
  displayName: string;
  handle: string;
  slug: string;
  profileUrl: string;
}

export interface ReceiptTotals {
  subtotalHours: number;
  subtotalDisplay: string;
  taxLabel: string;
  taxDisplay: string;
  totalMrrDisplay: string;
}

export interface ReceiptData {
  mode: ReceiptMode;
  receiptNumber: string;
  generatedAt: string;
  cached: boolean;
  isSample?: boolean;
  dataSourceMode: DataSourceMode;
  dataScopeNote: string;
  subject: ReceiptSubject;
  metrics: ReceiptMetricItem[];
  totals: ReceiptTotals;
  diagnosis: string;
  barcodeCode: string;
  shareSummary: string;
}

export interface HealthResponse {
  status: "ok";
  githubAuthMode: "authenticated" | "unauthenticated-fallback";
  uptimeSeconds: number;
  cache: {
    entries: number;
    maxEntries: number;
    ttlMs: number;
  };
}

export type ApiErrorCode =
  | "INVALID_INPUT"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "GITHUB_RATE_LIMITED"
  | "UPSTREAM_ERROR"
  | "INTERNAL_ERROR";

export type ClientErrorCode =
  | ApiErrorCode
  | "NETWORK_TIMEOUT"
  | "PNG_EXPORT_ERROR";

export interface ApiErrorResponse {
  error: {
    code: ApiErrorCode;
    message: string;
    retryAfterSeconds: number | null;
  };
}
