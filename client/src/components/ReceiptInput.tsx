import { AlertTriangle, Loader2, Printer } from "lucide-react";
import { type FormEvent, useRef } from "react";
import type { ClientErrorCode } from "@commitreceipt/shared";

const QUICK_TRY_EXAMPLES = ["torvalds", "gaearon", "sindresorhus"] as const;

interface ReceiptInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (rawInput: string) => void;
  onQuickTry: (handle: string) => void;
  isLoading: boolean;
  errorMessage: string | null;
  errorCode: ClientErrorCode | null;
  cooldownSeconds: number | null;
  canRetry: boolean;
  onRetry: () => void;
}

export function ReceiptInput({
  value,
  onChange,
  onSubmit,
  onQuickTry,
  isLoading,
  errorMessage,
  errorCode,
  cooldownSeconds,
  canRetry,
  onRetry,
}: ReceiptInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(value);
  };

  const isCooldownActive =
    cooldownSeconds !== null && cooldownSeconds > 0 && errorCode === "RATE_LIMITED";
  const isSubmitDisabled = isLoading || isCooldownActive;

  return (
    <div className="mt-6">
      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <label htmlFor="github-input" className="sr-only">
          GitHub username or repository URL
        </label>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm font-bold text-[var(--ink-placeholder)]"
            >
              @
            </span>
            <input
              ref={inputRef}
              id="github-input"
              name="githubInput"
              type="text"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={value}
              onChange={(event) => onChange(event.target.value)}
              placeholder="GitHub username or owner/repo"
              aria-invalid={errorMessage ? "true" : "false"}
              aria-describedby={errorMessage ? "receipt-error-banner" : undefined}
              className={`min-h-[46px] w-full rounded-lg border-2 bg-[var(--bg-input)] py-3 pl-8 pr-4 font-mono text-sm text-[var(--ink-primary)] shadow-sm transition-colors duration-200 placeholder:text-[var(--ink-placeholder)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] motion-reduce:transition-none ${
                errorMessage
                  ? "border-red-600/80 focus:border-red-700 dark:border-red-500/80 dark:focus:border-red-400"
                  : "border-zinc-900/20 focus:border-zinc-900 dark:border-[#34343D] dark:focus:border-[#F4F1EA]"
              }`}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitDisabled}
            className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--btn-primary-bg)] px-5 py-3 text-sm font-semibold tracking-tight text-[var(--btn-primary-text)] transition-colors duration-200 hover:bg-[var(--btn-primary-hover-bg)] hover:text-[var(--btn-primary-hover-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Printing...</span>
              </>
            ) : isCooldownActive ? (
              <span>Wait {cooldownSeconds}s</span>
            ) : (
              <>
                <Printer className="h-4 w-4" aria-hidden="true" />
                <span>Print Receipt</span>
              </>
            )}
          </button>
        </div>
      </form>

      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[var(--ink-secondary)]">
          Try an example:
        </span>
        {QUICK_TRY_EXAMPLES.map((handle) => (
          <button
            key={handle}
            type="button"
            disabled={isLoading || isCooldownActive}
            onClick={() => onQuickTry(handle)}
            className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--border-card)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono text-xs text-[var(--ink-tertiary)] transition-colors duration-200 hover:border-[var(--accent-text)] hover:text-[var(--accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
          >
            @{handle}
          </button>
        ))}
      </div>

      {errorMessage ? (
        <div
          id="receipt-error-banner"
          role="alert"
          className="mt-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 transition-colors duration-200 motion-reduce:transition-none dark:border-red-800/70 dark:bg-red-950/55 dark:text-red-100"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-300"
              aria-hidden="true"
            />
            <div className="flex-1">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-300">
                RECEIPT PRINTER JAM
              </p>
              <p className="mt-1 text-sm text-red-800 dark:text-red-200">{errorMessage}</p>
              {canRetry &&
              errorCode !== "INVALID_INPUT" &&
              errorCode !== "NOT_FOUND" &&
              !isCooldownActive ? (
                <button
                  type="button"
                  onClick={() => {
                    onRetry();
                    inputRef.current?.focus();
                  }}
                  className="mt-2.5 inline-flex min-h-[44px] items-center rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 transition-colors hover:border-red-700 hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] dark:border-red-800/80 dark:bg-red-900/40 dark:text-red-100 dark:hover:border-red-400 dark:hover:bg-red-900/70"
                >
                  Try Again
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
