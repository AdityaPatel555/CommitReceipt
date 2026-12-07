import { Check, Download, Link2, Loader2, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ReceiptData } from "@commitreceipt/shared";
import type { PngExportStatus } from "../hooks/usePngExport";
import { buildDeepLinkUrl, buildXShareIntentUrl } from "../lib/shareHelpers";

interface ShareBarProps {
  receipt: ReceiptData;
  isLoading: boolean;
  exportStatus: PngExportStatus;
  exportError: string | null;
  onDownloadPng: () => void;
}

export function ShareBar({
  receipt,
  isLoading,
  exportStatus,
  exportError,
  onDownloadPng,
}: ShareBarProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const deepLinkUrl = buildDeepLinkUrl(receipt);
  const xShareUrl = buildXShareIntentUrl(receipt, deepLinkUrl);

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(deepLinkUrl);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = deepLinkUrl;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "absolute";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        textarea.remove();
      }
      setCopied(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const isExporting = exportStatus === "rendering";

  return (
    <div className="mx-auto mt-3 w-full max-w-[376px]">
      {receipt.isSample ? (
        <p className="mb-2 text-center font-mono text-[11px] text-[var(--ink-secondary)] transition-colors duration-200 motion-reduce:transition-none">
          Previewing sample receipt — print yours above to share your own stats.
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
        <button
          type="button"
          onClick={onDownloadPng}
          disabled={isLoading || isExporting}
          className="col-span-2 inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--btn-primary-bg)] px-4 py-2.5 text-sm font-semibold tracking-tight text-[var(--btn-primary-text)] transition-colors duration-200 hover:bg-[var(--btn-primary-hover-bg)] hover:text-[var(--btn-primary-hover-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
        >
          {isExporting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Rendering PNG...</span>
            </>
          ) : exportStatus === "saved" ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Saved!</span>
            </>
          ) : (
            <>
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download PNG</span>
            </>
          )}
        </button>

        <a
          href={xShareUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={isLoading ? "true" : undefined}
          tabIndex={isLoading ? -1 : undefined}
          onClick={(event) => {
            if (isLoading) {
              event.preventDefault();
            }
          }}
          className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-card)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--ink-primary)] transition-colors duration-200 hover:border-[var(--ink-primary)] hover:bg-[var(--bg-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] motion-reduce:transition-none ${
            isLoading ? "pointer-events-none opacity-60" : receipt.isSample ? "opacity-85" : ""
          }`}
        >
          <Share2 className="h-4 w-4" aria-hidden="true" />
          <span>Share on X</span>
        </a>

        <button
          type="button"
          onClick={handleCopyLink}
          disabled={isLoading}
          className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-card)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--ink-primary)] transition-colors duration-200 hover:border-[var(--ink-primary)] hover:bg-[var(--bg-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none ${
            receipt.isSample ? "opacity-85" : ""
          }`}
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Link2 className="h-4 w-4" aria-hidden="true" />
              <span>Copy Link</span>
            </>
          )}
        </button>
      </div>

      {exportError ? (
        <p
          role="status"
          className="mt-2.5 rounded-md border border-[var(--border-card)] bg-[var(--bg-surface)] px-3 py-2 text-center text-xs text-[var(--ink-tertiary)]"
        >
          {exportError}
        </p>
      ) : null}
    </div>
  );
}
