export const DEFAULT_PORTFOLIO_URL =
  "https://aditya-patel-portfolio-jvsl.onrender.com/";
export const DEFAULT_GITHUB_REPO_URL =
  "https://github.com/AdityaPatel555/CommitReceipt";

export function resolveHttpUrl(
  rawValue: string | undefined,
  fallback: string
): string {
  const trimmed = rawValue?.trim() ?? "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : fallback;
}

export function buildAppConfig(env: Partial<ImportMetaEnv>) {
  const configuredPortfolio =
    env.VITE_PORTFOLIO_URL?.trim() || env.VITE_LABS_URL?.trim();

  return {
    apiBaseUrl: (env.VITE_API_BASE_URL ?? "").replace(/\/+$/, ""),
    watermarkDomain:
      env.VITE_APP_WATERMARK_DOMAIN?.trim() || "commit-receipt.vercel.app",
    makerName: env.VITE_MAKER_NAME?.trim() || "Aditya",
    makerXHandle: env.VITE_MAKER_X_HANDLE?.trim() || "",
    portfolioUrl: resolveHttpUrl(configuredPortfolio, DEFAULT_PORTFOLIO_URL),
    githubRepoUrl: resolveHttpUrl(
      env.VITE_GITHUB_REPO_URL,
      DEFAULT_GITHUB_REPO_URL
    ),
  } as const;
}

export const appConfig = buildAppConfig(import.meta.env);
