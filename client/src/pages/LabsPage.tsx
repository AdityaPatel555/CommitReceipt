import { Link } from "react-router-dom";

export function LabsPage() {
  return (
    <main className="desk-backdrop min-h-screen px-6 py-12">
      <div className="mx-auto max-w-3xl">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center text-sm font-semibold text-zinc-900 hover:text-[#D94826]"
        >
          ← Back to CommitReceipt
        </Link>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900">
          Labs
        </h1>
      </div>
    </main>
  );
}
