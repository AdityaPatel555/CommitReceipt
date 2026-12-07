import { ArrowLeft, ArrowUpRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { appConfig } from "../lib/config";
import { LABS_CATALOG, type LabsProjectStatus } from "../lib/labsCatalog";

function getStatusPillStyle(status: LabsProjectStatus): string {
  switch (status) {
    case "Live":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Building Next":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "Planned":
      return "bg-stone-200/70 text-stone-700 border-stone-300";
  }
}

export function LabsPage() {
  const normalizedXHandle = appConfig.makerXHandle.replace(/^@+/, "");

  return (
    <main className="desk-backdrop min-h-screen px-4 py-10 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-zinc-900 transition-colors hover:text-[#D94826] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94826]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to CommitReceipt</span>
        </Link>

        <header className="mt-6 border-b border-stone-300/80 pb-6">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-stone-400/50 bg-[#F4F1EA] px-3 py-1 font-mono text-[11px] text-stone-700">
            <Sparkles
              className="h-3.5 w-3.5 text-[#D94826]"
              aria-hidden="true"
            />
            <span>INDIE STUDIO PORTFOLIO</span>
          </div>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            {appConfig.makerName}&apos;s Labs
          </h1>
          <p className="mt-2 text-base text-stone-600">
            Shipping small, fast web apps every week.
          </p>

          {normalizedXHandle ? (
            <a
              href={`https://x.com/${encodeURIComponent(normalizedXHandle)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-[44px] items-center gap-1 font-mono text-xs font-semibold text-zinc-800 underline decoration-stone-400 underline-offset-4 hover:text-[#D94826] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94826]"
            >
              <span>Follow @{normalizedXHandle} on X</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : null}
        </header>

        <section
          aria-label="Studio projects"
          className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          {LABS_CATALOG.map((project) => {
            const pillClasses = getStatusPillStyle(project.status);

            const cardBody = (
              <div className="flex h-full flex-col justify-between rounded-xl border border-stone-300 bg-[#F4F1EA] p-5 transition-colors hover:border-zinc-900/50">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-lg font-bold tracking-tight text-zinc-900">
                      {project.name}
                    </h2>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${pillClasses}`}
                    >
                      {project.status}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-stone-600">
                    {project.tagline}
                  </p>
                </div>

                {project.href ? (
                  <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#D94826]">
                    <span>Open app</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                ) : null}
              </div>
            );

            if (project.href && project.isInternal) {
              return (
                <Link
                  key={project.id}
                  to={project.href}
                  className="block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94826]"
                >
                  {cardBody}
                </Link>
              );
            }

            if (project.href) {
              return (
                <a
                  key={project.id}
                  href={project.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D94826]"
                >
                  {cardBody}
                </a>
              );
            }

            return (
              <div key={project.id} className="block">
                {cardBody}
              </div>
            );
          })}
        </section>
      </div>
    </main>
  );
}
