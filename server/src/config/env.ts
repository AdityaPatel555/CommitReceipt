import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  GITHUB_TOKEN: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  ALLOWED_ORIGIN: z.string().trim().min(1).default("http://localhost:5173"),
  CACHE_TTL_MS: z.coerce.number().int().min(1000).default(21_600_000),
  CACHE_MAX_ENTRIES: z.coerce.number().int().min(1).max(50_000).default(2_000),
  RATE_LIMIT_MAX: z.coerce.number().int().min(1).default(30),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(900_000),
});

export type AppEnv = z.infer<typeof envSchema>;

function loadDotEnvIfPresent(): void {
  if (process.env.VITEST || process.env.NODE_ENV === "test") {
    return;
  }

  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const candidatePaths = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(currentDir, "../../.env"),
  ];

  for (const envPath of candidatePaths) {
    if (!fs.existsSync(envPath)) {
      continue;
    }

    const content = fs.readFileSync(envPath, "utf8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) {
        continue;
      }

      const eqIndex = line.indexOf("=");
      if (eqIndex <= 0) {
        continue;
      }

      const key = line.slice(0, eqIndex).trim();
      let value = line.slice(eqIndex + 1).trim();

      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }

      if (process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
    break;
  }
}

export function loadEnv(overrides?: Partial<Record<string, string | undefined>>): AppEnv {
  loadDotEnvIfPresent();
  const merged: Record<string, string | undefined> = {
    ...process.env,
    ...overrides,
  };
  return envSchema.parse(merged);
}
