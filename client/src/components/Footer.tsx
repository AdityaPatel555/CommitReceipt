import { ArrowUpRight, Github, Star } from "lucide-react";
import { appConfig } from "../lib/config";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-stone-300/80 pt-6">
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-stone-300 bg-[#F4F1EA] px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold tracking-tight text-zinc-900">
              Enjoying CommitReceipt?
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-stone-600">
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
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-[#F7F5EE] px-4 py-2 text-xs font-semibold text-zinc-900 transition-colors hover:border-zinc-900 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94826]"
            >
              <span>More work by {appConfig.makerName}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <a
              href={appConfig.githubRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Star on GitHub — open the CommitReceipt repository (opens in a new tab)"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold tracking-tight text-[#F7F5EE] transition-colors hover:bg-[#B83B1D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94826]"
            >
              <Github className="h-4 w-4" aria-hidden="true" />
              <span>Star on GitHub</span>
              <Star className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-2 text-center text-xs text-stone-600 sm:flex-row sm:text-left">
          <p>
            Built by{" "}
            <span className="font-medium text-zinc-900">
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
