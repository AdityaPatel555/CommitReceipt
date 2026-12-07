import cors from "cors";
import express, { type Express, type Request, type Response } from "express";
import helmet from "helmet";
import type { HealthResponse, ReceiptData } from "@commitreceipt/shared";
import { loadEnv, type AppEnv } from "./config/env.js";
import {
  createErrorHandler,
  notFoundApiHandler,
} from "./middleware/errorHandler.js";
import { createReceiptRateLimiter } from "./middleware/rateLimiter.js";
import { createRequestLogger } from "./middleware/requestLogger.js";
import { createReceiptRouter } from "./routes/receiptRoutes.js";
import { TtlCache } from "./services/cacheService.js";
import {
  createGitHubClient,
  type GitHubClient,
} from "./services/githubClient.js";

export interface CreateAppOptions {
  env?: AppEnv;
  cache?: TtlCache<ReceiptData>;
  githubClient?: GitHubClient;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const appEnv = options.env ?? loadEnv();
  const cache =
    options.cache ??
    new TtlCache<ReceiptData>({
      ttlMs: appEnv.CACHE_TTL_MS,
      maxEntries: appEnv.CACHE_MAX_ENTRIES,
    });
  const githubClient =
    options.githubClient ??
    createGitHubClient({
      token: appEnv.GITHUB_TOKEN,
    });

  const app = express();

  app.set("trust proxy", 1);
  app.use(helmet());

  const allowedOrigins = appEnv.ALLOWED_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(requestOrigin, callback) {
        if (!requestOrigin || allowedOrigins.includes(requestOrigin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      methods: ["GET"],
      exposedHeaders: ["X-Cache"],
    })
  );

  app.use(createRequestLogger());
  app.use(express.json({ limit: "16kb" }));

  app.get("/api/health", (_req: Request, res: Response<HealthResponse>) => {
    const cacheStats = cache.getStats();
    res.status(200).json({
      status: "ok",
      githubAuthMode: appEnv.GITHUB_TOKEN
        ? "authenticated"
        : "unauthenticated-fallback",
      uptimeSeconds: Math.floor(process.uptime()),
      cache: cacheStats,
    });
  });

  const receiptRateLimiter = createReceiptRateLimiter(
    appEnv.RATE_LIMIT_MAX,
    appEnv.RATE_LIMIT_WINDOW_MS
  );
  app.use(
    "/api/receipt",
    receiptRateLimiter,
    createReceiptRouter({ cache, githubClient })
  );

  app.use("/api", notFoundApiHandler);
  app.use(createErrorHandler(appEnv.NODE_ENV === "production"));

  return app;
}
