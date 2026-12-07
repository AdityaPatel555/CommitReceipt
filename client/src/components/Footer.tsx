import { ArrowUpRight, Github, Star } from "lucide-react";
import { appConfig } from "../lib/config";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-[var(--border-subtle)] pt-6 transition-colors duration-200 motion-reduce:transition-none">
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-[var(--border-card)] bg-[var(--bg-surface)] px-5 py-4 transition-colors duration-200 motion-reduce:transition-none sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold tracking-tight text-[var(--ink-primary)]">
              Enjoying CommitReceipt?
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Give this project a star on GitHub. It helps other developers
              discover it.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
            <a
              href={appConfig.portfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`More work by ${appConfig.makerName} — explore ${appConfig.makerName}'s portfolio (opens in a new tab)`}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-card)] bg-[var(--bg-surface-elevated)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] transition-colors duration-200 hover:border-[var(--ink-primary)] hover:bg-[var(--bg-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] motion-reduce:transition-none"
            >
              <span>More work by {appConfig.makerName}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <a
              href={appConfig.githubRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Star on GitHub — open the CommitReceipt repository (opens in a new tab)"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--btn-primary-bg)] px-4 py-2 text-xs font-semibold tracking-tight text-[var(--btn-primary-text)] transition-colors duration-200 hover:bg-[var(--btn-primary-hover-bg)] hover:text-[var(--btn-primary-hover-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] motion-reduce:transition-none"
            >
              <Github className="h-4 w-4" aria-hidden="true" />
              <span>Star on GitHub</span>
              <Star className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-2 text-center text-xs text-[var(--ink-secondary)] sm:flex-row sm:text-left">
          <p>
            Built by{" "}
            <span className="font-medium text-[var(--ink-primary)]">
              {appConfig.makerName}
            </span>
          </p>

          <p>
            100% public GitHub data · Zero login · Not affiliated with GitHub
          </p>
        </div>
      </div>
    </footer>
  );
}
