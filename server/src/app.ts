import cors from "cors";
import express, { type Express, type Request, type Response } from "express";
import helmet from "helmet";
import type { HealthResponse } from "@commitreceipt/shared";
import { loadEnv, type AppEnv } from "./config/env.js";

export interface CreateAppOptions {
  env?: AppEnv;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const appEnv = options.env ?? loadEnv();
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
    })
  );

  app.use(express.json({ limit: "16kb" }));

  app.get("/api/health", (_req: Request, res: Response<HealthResponse>) => {
    res.status(200).json({
      status: "ok",
      githubAuthMode: appEnv.GITHUB_TOKEN
        ? "authenticated"
        : "unauthenticated-fallback",
      uptimeSeconds: Math.floor(process.uptime()),
      cache: {
        entries: 0,
        maxEntries: appEnv.CACHE_MAX_ENTRIES,
        ttlMs: appEnv.CACHE_TTL_MS,
      },
    });
  });

  return app;
}
