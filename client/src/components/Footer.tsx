import { Link } from "react-router-dom";
import { appConfig } from "../lib/config";

export function Footer() {
  const hasExternalLabs = /^https?:\/\//i.test(appConfig.labsUrl);

  return (
    <footer className="mt-12 border-t border-stone-300/80 pt-6">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 text-center text-xs text-stone-600 sm:flex-row sm:text-left">
        <p>
          Built by{" "}
          <span className="font-medium text-zinc-900">
            {appConfig.makerName}
          </span>{" "}
          ·{" "}
          {hasExternalLabs ? (
            <a
              href={appConfig.labsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-zinc-900 underline decoration-stone-500 underline-offset-4 transition-colors hover:text-[#A33217] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94826]"
            >
              See my other tools →
            </a>
          ) : (
            <Link
              to="/labs"
              className="font-semibold text-zinc-900 underline decoration-stone-500 underline-offset-4 transition-colors hover:text-[#A33217] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94826]"
            >
              See my other tools →
            </Link>
          )}
        </p>

        <p>100% public GitHub data · Zero login · Not affiliated with GitHub</p>
      </div>
    </footer>
  );
}
