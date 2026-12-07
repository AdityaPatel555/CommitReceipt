import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { ReceiptData } from "@commitreceipt/shared";
import { Footer } from "../components/Footer";
import { ReceiptCard } from "../components/ReceiptCard";
import { ReceiptInput } from "../components/ReceiptInput";
import { ShareBar } from "../components/ShareBar";
import { usePngExport } from "../hooks/usePngExport";
import { useReceipt, type ValidTarget } from "../hooks/useReceipt";
import { warmUpBackend } from "../lib/apiClient";
import { normalizeGitHubInput } from "../lib/inputNormalizer";

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [inputValue, setInputValue] = useState("");
  const exportRef = useRef<HTMLDivElement | null>(null);
  const lastCompletedDeepLinkRef = useRef<string | null>(null);

  const { isExporting, exportStatus, exportError, exportPng, clearExportError } =
    usePngExport();

  const handleReceiptSuccess = useCallback(
    (data: ReceiptData, target: ValidTarget) => {
      if (data.mode === "repo") {
        lastCompletedDeepLinkRef.current = `repo:${data.subject.handle.toLowerCase()}`;
        setSearchParams({ repo: data.subject.handle }, { replace: false });
      } else {
        lastCompletedDeepLinkRef.current = `u:${data.subject.slug.toLowerCase()}`;
        setSearchParams({ u: data.subject.slug }, { replace: false });
      }
      void target;
    },
    [setSearchParams]
  );

  const {
    viewState,
    receipt,
    isLoading,
    errorMessage,
    errorCode,
    cooldownSeconds,
    lastTarget,
    submitTarget,
    setValidationError,
    retryLast,
  } = useReceipt({ onSuccess: handleReceiptSuccess });

  useEffect(() => {
    warmUpBackend();
  }, []);

  const userParam = searchParams.get("u")?.trim() ?? "";
  const repoParam = searchParams.get("repo")?.trim() ?? "";

  useEffect(() => {
    const rawQuery = repoParam || userParam;
    const key = repoParam
      ? `repo:${repoParam.toLowerCase()}`
      : userParam
        ? `u:${userParam.toLowerCase()}`
        : "";

    if (!key) {
      lastCompletedDeepLinkRef.current = null;
      return;
    }

    if (lastCompletedDeepLinkRef.current === key) {
      return;
    }

    const normalized = normalizeGitHubInput(rawQuery);
    if (!normalized.ok) {
      lastCompletedDeepLinkRef.current = key;
      setInputValue(rawQuery);
      setValidationError(normalized.message);
      return;
    }

    setInputValue(normalized.displayInput);
    clearExportError();
    void submitTarget(normalized);
  }, [
    clearExportError,
    repoParam,
    setValidationError,
    submitTarget,
    userParam,
  ]);

  const handleSubmitInput = (raw: string) => {
    const normalized = normalizeGitHubInput(raw);
    if (!normalized.ok) {
      setValidationError(normalized.message);
      return;
    }

    clearExportError();
    setInputValue(normalized.displayInput);
    void submitTarget(normalized);
  };

  const handleQuickTry = (handle: string) => {
    const normalized = normalizeGitHubInput(handle);
    if (!normalized.ok) {
      return;
    }
    clearExportError();
    setInputValue(normalized.displayInput);
    void submitTarget(normalized);
  };

  const statusAnnouncement =
    viewState === "loading"
      ? "Printing thermal receipt..."
      : viewState === "coldStartSlow"
        ? "Waking up the thermal printer (free server cold start, ~20–40s)..."
        : viewState === "ready"
          ? `Receipt ready for ${receipt.subject.handle}.`
          : "";

  return (
    <main className="desk-backdrop min-h-screen px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-5xl">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <section className="lg:col-span-6 lg:pt-6">
            <span className="inline-block rounded-full border border-stone-400/50 bg-[#F4F1EA] px-3 py-1 font-mono text-[11px] font-medium tracking-wider text-stone-700">
              100% FREE · PUBLIC GITHUB DATA
            </span>

            <h1 className="mt-4 text-3xl font-bold leading-[1.08] tracking-tight text-zinc-900 sm:text-5xl">
              Print your GitHub suffering.
            </h1>

            <p className="mt-3.5 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg">
              Paste any public GitHub username or repo URL to generate a
              brutally honest thermal-paper receipt of your late-night commits,
              caffeine debt, and{" "}
              <span className="font-mono font-semibold text-zinc-900">
                $0.00 MRR
              </span>
              .
            </p>

            <ReceiptInput
              value={inputValue}
              onChange={setInputValue}
              onSubmit={handleSubmitInput}
              onQuickTry={handleQuickTry}
              isLoading={isLoading}
              errorMessage={errorMessage}
              errorCode={errorCode}
              cooldownSeconds={cooldownSeconds}
              canRetry={Boolean(lastTarget)}
              onRetry={() => {
                void retryLast();
              }}
            />

            <p className="mt-4 font-mono text-[11px] text-stone-500">
              Zero login · Zero OAuth · Strictly public GitHub activity
            </p>
          </section>

          <section
            aria-label="Thermal receipt preview"
            className="flex flex-col items-center lg:col-span-6"
          >
            <div
              aria-live="polite"
              className={
                isLoading
                  ? "mb-3 w-full max-w-[376px] rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-center shadow-md"
                  : "sr-only"
              }
            >
              {statusAnnouncement ? (
                <p
                  className={
                    isLoading
                      ? "font-mono text-xs font-bold tracking-wider text-[#F7F5EE]"
                      : undefined
                  }
                >
                  {statusAnnouncement}
                </p>
              ) : null}
            </div>

            <div
              ref={exportRef}
              className="w-full max-w-[416px] rounded-xl bg-[#E8E4DA] p-4 sm:p-5"
            >
              <ReceiptCard
                receipt={receipt}
                dimmed={isLoading}
                animateKey={`${receipt.subject.slug}-${receipt.receiptNumber}-${receipt.isSample ? "sample" : "live"}`}
              />
            </div>

            <ShareBar
              receipt={receipt}
              isLoading={isLoading || isExporting}
              exportStatus={exportStatus}
              exportError={exportError}
              onDownloadPng={() => {
                void exportPng(exportRef.current, receipt.subject.slug);
              }}
            />
          </section>
        </div>

        <Footer />
      </div>
    </main>
  );
}
