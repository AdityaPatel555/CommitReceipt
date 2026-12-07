import { z } from "zod";
import { AppError } from "./errors.js";

const GITHUB_USERNAME_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const GITHUB_REPO_REGEX = /^[a-zA-Z0-9._-]{1,100}$/;

const usernameSchema = z
  .string()
  .regex(GITHUB_USERNAME_REGEX)
  .refine((value) => !value.includes("--"), {
    message: "Username cannot contain consecutive hyphens",
  });

const repoSchema = z
  .string()
  .regex(GITHUB_REPO_REGEX)
  .refine((value) => value !== "." && value !== "..", {
    message: "Invalid repository segment",
  });

const tzOffsetSchema = z.number().int().min(-720).max(840);

export function validateUsername(raw: unknown): string {
  const parsed = usernameSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AppError(
      400,
      "INVALID_INPUT",
      "That doesn't look like a valid GitHub username. Try something like 'torvalds' or 'facebook/react'."
    );
  }
  return parsed.data;
}

export function validateRepoParams(
  ownerRaw: unknown,
  repoRaw: unknown
): { owner: string; repo: string } {
  const ownerParsed = usernameSchema.safeParse(ownerRaw);
  const repoParsed = repoSchema.safeParse(repoRaw);

  if (!ownerParsed.success || !repoParsed.success) {
    throw new AppError(
      400,
      "INVALID_INPUT",
      "That doesn't look like a valid GitHub owner/repo slug. Try something like 'facebook/react'."
    );
  }

  return {
    owner: ownerParsed.data,
    repo: repoParsed.data,
  };
}

export function validateTzOffset(raw: unknown): number {
  if (raw === undefined || raw === null || raw === "") {
    return 0;
  }

  if (typeof raw === "number") {
    const parsed = tzOffsetSchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError(
        400,
        "INVALID_INPUT",
        "Timezone offset must be an integer between -720 and 840 minutes."
      );
    }
    return Object.is(parsed.data, -0) ? 0 : parsed.data;
  }

  if (typeof raw !== "string" || !/^-?\d+$/.test(raw.trim())) {
    throw new AppError(
      400,
      "INVALID_INPUT",
      "Timezone offset must be an integer between -720 and 840 minutes."
    );
  }

  const numeric = Number(raw.trim());
  const parsed = tzOffsetSchema.safeParse(numeric);
  if (!parsed.success) {
    throw new AppError(
      400,
      "INVALID_INPUT",
      "Timezone offset must be an integer between -720 and 840 minutes."
    );
  }

  return Object.is(parsed.data, -0) ? 0 : parsed.data;
}
