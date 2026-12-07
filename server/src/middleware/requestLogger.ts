import type { NextFunction, Request, Response } from "express";

export interface RequestLogEntry {
  event: "http_request";
  method: string;
  path: string;
  statusCode: number;
  durationMs: number;
  cacheStatus: string | null;
}

export function createRequestLogger(
  emit: (entry: RequestLogEntry) => void = (entry) => {
    if (process.env.NODE_ENV !== "test") {
      console.info(JSON.stringify(entry));
    }
  }
) {
  return function requestLogger(
    req: Request,
    res: Response,
    next: NextFunction
  ): void {
    const startNs = process.hrtime.bigint();

    res.on("finish", () => {
      const durationMs = Number(
        (process.hrtime.bigint() - startNs) / 1_000_000n
      );
      const cacheHeader = res.getHeader("X-Cache");
      const cacheStatus =
        typeof cacheHeader === "string"
          ? cacheHeader
          : Array.isArray(cacheHeader)
            ? cacheHeader[0] ?? null
            : null;

      emit({
        event: "http_request",
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        durationMs,
        cacheStatus,
      });
    });

    next();
  };
}
