export function HomePage() {
  return (
    <main className="desk-backdrop min-h-screen px-4 py-10">
      <div className="mx-auto max-w-5xl">
        <span className="inline-block rounded-full border border-stone-400/50 bg-[#F4F1EA] px-3 py-1 font-mono text-xs text-stone-700">
          100% FREE · PUBLIC GITHUB DATA
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 sm:text-5xl">
          Print your GitHub suffering.
        </h1>
        <p className="mt-3 max-w-xl text-base text-stone-600 sm:text-lg">
          Paste any public GitHub username or repo URL to generate a brutally honest thermal-paper receipt.
        </p>
      </div>
    </main>
  );
}
