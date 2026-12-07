import type { Request, Response } from "express";
import rateLimit from "express-rate-limit";
import type { ApiErrorResponse } from "@commitreceipt/shared";

export function createReceiptRateLimiter(
  maxRequests: number,
  windowMs: number
) {
  return rateLimit({
    windowMs,
    limit: maxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    handler(_req: Request, res: Response<ApiErrorResponse>, _next, options) {
      const retryHeader = res.getHeader("Retry-After");
      const parsedHeader =
        typeof retryHeader === "string" || typeof retryHeader === "number"
          ? Number(retryHeader)
          : Number.NaN;
      const retryAfterSeconds =
        Number.isFinite(parsedHeader) && parsedHeader > 0
          ? Math.ceil(parsedHeader)
          : Math.max(1, Math.ceil(options.windowMs / 1000));

      res.status(429).json({
        error: {
          code: "RATE_LIMITED",
          message: `Easy there, speed printer! Too many receipts in a row. Please wait ${retryAfterSeconds}s and try again.`,
          retryAfterSeconds,
        },
      });
    },
  });
}
