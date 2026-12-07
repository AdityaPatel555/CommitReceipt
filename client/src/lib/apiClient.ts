import type {
  ApiErrorCode,
  ApiErrorResponse,
  ClientErrorCode,
  ReceiptData,
} from "@commitreceipt/shared";
import { appConfig } from "./config";
import type { NormalizedGitHubTarget } from "./inputNormalizer";

export const CLIENT_TIMEOUT_MS = 55_000;

export class ClientApiError extends Error {
  readonly code: ClientErrorCode;
  readonly retryAfterSeconds: number | null;
  readonly statusCode?: number;

  constructor(
    code: ClientErrorCode,
    message: string,
    retryAfterSeconds: number | null = null,
    statusCode?: number
  ) {
    super(message);
    this.name = "ClientApiError";
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
    this.statusCode = statusCode;
  }
}

export function mapErrorToFriendlyMessage(
  code: ClientErrorCode,
  retryAfterSeconds: number | null
): string {
  switch (code) {
    case "INVALID_INPUT":
      return "That doesn't look like a valid GitHub username or owner/repo URL. Try something like 'torvalds' or 'facebook/react'.";
    case "NOT_FOUND":
      return "Couldn't find that GitHub profile or public repo. Double-check the spelling — private repos stay hidden!";
    case "RATE_LIMITED": {
      const waitSec = retryAfterSeconds ?? 60;
      return `Easy there, speed printer! Too many receipts in a row. Please wait ${waitSec}s and try again.`;
    }
    case "GITHUB_RATE_LIMITED": {
      const mins = Math.max(1, Math.ceil((retryAfterSeconds ?? 60) / 60));
      return `Our GitHub receipt printer ran out of thermal paper (GitHub API limit reached). Try again in ~${mins} min.`;
    }
    case "UPSTREAM_ERROR":
      return "GitHub took too long to answer our receipt printer. Give it another shot in a few seconds.";
    case "NETWORK_TIMEOUT":
      return "The thermal printer server took too long to wake up. Click 'Try Again' — it should be warm now!";
    case "PNG_EXPORT_ERROR":
      return "Couldn't auto-download the PNG in this browser. You can take a quick screenshot of your receipt above!";
    case "INTERNAL_ERROR":
    default:
      return "Printer jam on our end! Refresh or try again in a moment.";
  }
}

function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (typeof value !== "object" || value === null || !("error" in value)) {
    return false;
  }
  const err = (value as { error?: unknown }).error;
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    "message" in err
  );
}

export async function fetchReceipt(
  target: Extract<NormalizedGitHubTarget, { ok: true }>,
  externalSignal?: AbortSignal
): Promise<ReceiptData> {
  const tzOffset = new Date().getTimezoneOffset();
  const basePath =
    target.mode === "user"
      ? `/api/receipt/${encodeURIComponent(target.username)}`
      : `/api/receipt/repo/${encodeURIComponent(target.owner)}/${encodeURIComponent(target.repo)}`;

  const url = `${appConfig.apiBaseUrl}${basePath}?tzOffset=${tzOffset}`;

  const timeoutController = new AbortController();
  let timedOut = false;

  const timeoutId = setTimeout(() => {
    timedOut = true;
    timeoutController.abort();
  }, CLIENT_TIMEOUT_MS);

  const onExternalAbort = () => {
    timeoutController.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      throw new DOMException("Aborted", "AbortError");
    }
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: timeoutController.signal,
    });

    if (!response.ok) {
      let body: unknown = null;
      try {
        body = await response.json();
      } catch {
        body = null;
      }

      if (isApiErrorResponse(body)) {
        const code = body.error.code as ApiErrorCode;
        const retry = body.error.retryAfterSeconds ?? null;
        throw new ClientApiError(
          code,
          mapErrorToFriendlyMessage(code, retry),
          retry,
          response.status
        );
      }

      const fallbackCode: ApiErrorCode =
        response.status === 404
          ? "NOT_FOUND"
          : response.status === 429
            ? "RATE_LIMITED"
            : response.status === 503
              ? "GITHUB_RATE_LIMITED"
              : response.status === 502
                ? "UPSTREAM_ERROR"
                : "INTERNAL_ERROR";

      throw new ClientApiError(
        fallbackCode,
        mapErrorToFriendlyMessage(fallbackCode, null),
        null,
        response.status
      );
    }

    return (await response.json()) as ReceiptData;
  } catch (error) {
    if (error instanceof ClientApiError) {
      throw error;
    }

    if (error instanceof Error && error.name === "AbortError") {
      if (timedOut) {
        throw new ClientApiError(
          "NETWORK_TIMEOUT",
          mapErrorToFriendlyMessage("NETWORK_TIMEOUT", null)
        );
      }
      throw error;
    }

    throw new ClientApiError(
      "UPSTREAM_ERROR",
      "Could not reach the receipt printer server. Please try again in a moment."
    );
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export function warmUpBackend(): void {
  fetch(`${appConfig.apiBaseUrl}/api/health`, {
    method: "GET",
    headers: { Accept: "application/json" },
  }).catch(() => {
    // Silent best-effort Render free-tier warm-up
  });
}
