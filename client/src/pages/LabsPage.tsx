import { ArrowLeft, ArrowUpRight, Github, Sparkles, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "../components/ThemeToggle";
import { appConfig } from "../lib/config";
import { LABS_CATALOG } from "../lib/labsCatalog";

export function LabsPage() {
  const normalizedXHandle = appConfig.makerXHandle.replace(/^@+/, "");

  return (
    <main className="desk-backdrop min-h-screen px-4 py-8 transition-colors duration-200 motion-reduce:transition-none sm:px-6 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <nav
          aria-label="Page navigation and color theme"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:text-[var(--accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to CommitReceipt</span>
          </Link>

          <ThemeToggle />
        </nav>

        <header className="mt-6 border-b border-[var(--border-subtle)] pb-6 transition-colors duration-200 motion-reduce:transition-none">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-pill)] bg-[var(--bg-surface)] px-3 py-1 font-mono text-[11px] text-[var(--ink-tertiary)] transition-colors duration-200 motion-reduce:transition-none">
            <Sparkles
              className="h-3.5 w-3.5 text-[#D94826] dark:text-[#F07354]"
              aria-hidden="true"
            />
            <span>CREATOR DISCOVERY</span>
          </div>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            {appConfig.makerName}&apos;s Labs
          </h1>
          <p className="mt-2 text-base text-[var(--ink-secondary)]">
            CommitReceipt lives here. Explore my portfolio for my real work, or
            view the CommitReceipt source on GitHub.
          </p>

          {normalizedXHandle ? (
            <a
              href={`https://x.com/${encodeURIComponent(normalizedXHandle)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-[44px] items-center gap-1 font-mono text-xs font-semibold text-[var(--ink-primary)] underline decoration-stone-400 underline-offset-4 transition-colors hover:text-[var(--accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] dark:decoration-zinc-600"
            >
              <span>Follow @{normalizedXHandle} on X</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : null}
        </header>

        <section
          aria-label="Creator portfolio"
          className="mt-8 rounded-xl border border-[var(--border-card)] bg-[var(--bg-surface)] p-6 transition-colors duration-200 motion-reduce:transition-none sm:p-7"
        >
          <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <span className="inline-block rounded-full border border-[var(--border-card)] bg-[var(--bg-surface-elevated)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink-tertiary)]">
                PORTFOLIO WEBSITE
              </span>
              <h2 className="mt-3 text-xl font-bold tracking-tight text-[var(--ink-primary)]">
                Explore {appConfig.makerName}&apos;s Portfolio
              </h2>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[var(--ink-secondary)]">
                Visit my personal portfolio website to see my real work, live
                projects, and background.
              </p>
            </div>

            <a
              href={appConfig.portfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Explore ${appConfig.makerName}'s personal portfolio website (opens in a new tab)`}
              className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[var(--btn-primary-bg)] px-5 py-2.5 text-sm font-semibold tracking-tight text-[var(--btn-primary-text)] transition-colors hover:bg-[var(--btn-primary-hover-bg)] hover:text-[var(--btn-primary-hover-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] sm:w-auto"
            >
              <span>Visit Portfolio</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </section>

        <section
          aria-label="Live application and source repository"
          className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          {LABS_CATALOG.map((project) => (
            <Link
              key={project.id}
              to={project.href}
              className="block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
            >
              <div className="flex h-full flex-col justify-between rounded-xl border border-[var(--border-card)] bg-[var(--bg-surface)] p-5 transition-colors duration-200 hover:border-[var(--border-card-hover)] motion-reduce:transition-none">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-lg font-bold tracking-tight text-[var(--ink-primary)]">
                      {project.name}
                    </h2>
                    <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {project.status}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {project.tagline}
                  </p>
                </div>

                <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-text)]">
                  <span>Open app</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
              </div>
            </Link>
          ))}

          <a
            href={appConfig.githubRepoUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Star on GitHub — open the CommitReceipt repository (opens in a new tab)"
            className="block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
          >
            <div className="flex h-full flex-col justify-between rounded-xl border border-[var(--border-card)] bg-[var(--bg-surface)] p-5 transition-colors duration-200 hover:border-[var(--border-card-hover)] motion-reduce:transition-none">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-bold tracking-tight text-[var(--ink-primary)]">
                    CommitReceipt on GitHub
                  </h2>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border-card)] bg-[var(--bg-surface-elevated)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink-tertiary)]">
                    <Github className="h-3 w-3" aria-hidden="true" />
                    <span>Public</span>
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Enjoying CommitReceipt? Give this project a star on GitHub. It
                  helps other developers discover it.
                </p>
              </div>

              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)]">
                <Star className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Star on GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
            </div>
          </a>
        </section>
      </div>
    </main>
  );
}
