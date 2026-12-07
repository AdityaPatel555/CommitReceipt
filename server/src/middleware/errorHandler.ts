import type { NextFunction, Request, Response } from "express";
import type { ApiErrorResponse } from "@commitreceipt/shared";
import { AppError } from "../utils/errors.js";

export function notFoundApiHandler(
  _req: Request,
  res: Response<ApiErrorResponse>
): void {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "API endpoint not found.",
      retryAfterSeconds: null,
    },
  });
}

export function createErrorHandler(isProduction: boolean) {
  return function errorHandler(
    err: unknown,
    _req: Request,
    res: Response<ApiErrorResponse>,
    _next: NextFunction
  ): void {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: {
          code: err.code,
          message: err.message,
          retryAfterSeconds: err.retryAfterSeconds,
        },
      });
      return;
    }

    const safeMessage =
      err instanceof Error ? err.message : "Unknown internal server error";
    if (!isProduction && err instanceof Error && err.stack) {
      console.error(
        JSON.stringify({
          event: "unhandled_error",
          message: safeMessage,
          stack: err.stack,
        })
      );
    } else {
      console.error(
        JSON.stringify({
          event: "unhandled_error",
          message: safeMessage,
        })
      );
    }

    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Printer jam on our end! Refresh or try again in a moment.",
        retryAfterSeconds: null,
      },
    });
  };
}
