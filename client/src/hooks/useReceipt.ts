import type { ClientErrorCode, ReceiptData } from "@commitreceipt/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { ClientApiError, fetchReceipt } from "../lib/apiClient";
import type { NormalizedGitHubTarget } from "../lib/inputNormalizer";
import { SAMPLE_RECEIPT } from "../lib/sampleReceipt";

export type ReceiptViewState =
  | "sample"
  | "loading"
  | "coldStartSlow"
  | "ready"
  | "error";

export type ValidTarget = Extract<NormalizedGitHubTarget, { ok: true }>;

export interface UseReceiptOptions {
  coldStartThresholdMs?: number;
  onSuccess?: (receipt: ReceiptData, target: ValidTarget) => void;
}

export interface UseReceiptResult {
  viewState: ReceiptViewState;
  receipt: ReceiptData;
  isLoading: boolean;
  errorMessage: string | null;
  errorCode: ClientErrorCode | null;
  cooldownSeconds: number | null;
  lastTarget: ValidTarget | null;
  submitTarget: (target: ValidTarget) => Promise<void>;
  setValidationError: (message: string) => void;
  retryLast: () => Promise<void>;
}

export function useReceipt(options: UseReceiptOptions = {}): UseReceiptResult {
  const coldStartThresholdMs = options.coldStartThresholdMs ?? 3500;
  const onSuccessRef = useRef(options.onSuccess);
  onSuccessRef.current = options.onSuccess;

  const [viewState, setViewState] = useState<ReceiptViewState>("sample");
  const [receipt, setReceipt] = useState<ReceiptData>(SAMPLE_RECEIPT);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<ClientErrorCode | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState<number | null>(null);
  const [lastTarget, setLastTarget] = useState<ValidTarget | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const coldStartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearColdStartTimer = useCallback(() => {
    if (coldStartTimerRef.current) {
      clearTimeout(coldStartTimerRef.current);
      coldStartTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      const activeController = abortRef.current;
      abortRef.current = null;
      activeController?.abort();
      clearColdStartTimer();
    };
  }, [clearColdStartTimer]);

  useEffect(() => {
    if (cooldownSeconds === null || cooldownSeconds <= 0) {
      return;
    }
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => {
        if (prev === null || prev <= 1) {
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  const submitTarget = useCallback(
    async (target: ValidTarget) => {
      abortRef.current?.abort();
      clearColdStartTimer();

      const controller = new AbortController();
      abortRef.current = controller;

      setLastTarget(target);
      setErrorMessage(null);
      setErrorCode(null);
      setCooldownSeconds(null);
      setViewState("loading");

      coldStartTimerRef.current = setTimeout(() => {
        if (!controller.signal.aborted) {
          setViewState("coldStartSlow");
        }
      }, coldStartThresholdMs);

      try {
        const data = await fetchReceipt(target, controller.signal);
        if (controller.signal.aborted) {
          return;
        }
        clearColdStartTimer();
        setReceipt(data);
        setViewState("ready");
        onSuccessRef.current?.(data, target);
      } catch (error) {
        if (abortRef.current !== controller) {
          return;
        }
        if (
          controller.signal.aborted ||
          (error instanceof Error && error.name === "AbortError")
        ) {
          clearColdStartTimer();
          setViewState((prev) =>
            prev === "loading" || prev === "coldStartSlow" ? "sample" : prev
          );
          return;
        }

        clearColdStartTimer();
        if (error instanceof ClientApiError) {
          setErrorCode(error.code);
          setErrorMessage(error.message);
          if (error.code === "RATE_LIMITED" && error.retryAfterSeconds) {
            setCooldownSeconds(error.retryAfterSeconds);
          }
        } else {
          setErrorCode("INTERNAL_ERROR");
          setErrorMessage(
            "Printer jam on our end! Refresh or try again in a moment."
          );
        }
        setViewState("error");
      }
    },
    [clearColdStartTimer, coldStartThresholdMs]
  );

  const setValidationError = useCallback(
    (message: string) => {
      abortRef.current?.abort();
      clearColdStartTimer();
      setErrorCode("INVALID_INPUT");
      setErrorMessage(message);
      setCooldownSeconds(null);
      setViewState("error");
    },
    [clearColdStartTimer]
  );

  const retryLast = useCallback(async () => {
    if (lastTarget) {
      await submitTarget(lastTarget);
    }
  }, [lastTarget, submitTarget]);

  return {
    viewState,
    receipt,
    isLoading: viewState === "loading" || viewState === "coldStartSlow",
    errorMessage,
    errorCode,
    cooldownSeconds,
    lastTarget,
    submitTarget,
    setValidationError,
    retryLast,
  };
}
