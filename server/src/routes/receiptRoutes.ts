import { Router, type NextFunction, type Request, type Response } from "express";
import type { ReceiptData } from "@commitreceipt/shared";
import {
  buildRepoCacheKey,
  buildUserCacheKey,
  getCanonicalTimezoneOffsetMinutes,
  type TtlCache,
} from "../services/cacheService.js";
import type { GitHubClient } from "../services/githubClient.js";
import {
  calculateRepoReceipt,
  calculateUserReceipt,
} from "../services/receiptCalculator.js";
import {
  validateRepoParams,
  validateTzOffset,
  validateUsername,
} from "../utils/inputParser.js";

export interface ReceiptRouterDeps {
  cache: TtlCache<ReceiptData>;
  githubClient: GitHubClient;
}

export function createReceiptRouter({
  cache,
  githubClient,
}: ReceiptRouterDeps): Router {
  const router = Router();

  router.get(
    "/repo/:owner/:repo",
    async (
      req: Request,
      res: Response<ReceiptData>,
      next: NextFunction
    ): Promise<void> => {
      try {
        const { owner, repo } = validateRepoParams(
          req.params.owner,
          req.params.repo
        );
        const tzOffset = validateTzOffset(req.query.tzOffset);
        const canonicalTzOffsetMinutes =
          getCanonicalTimezoneOffsetMinutes(tzOffset);
        const cacheKey = buildRepoCacheKey(owner, repo, tzOffset);

        const cached = cache.get(cacheKey);
        if (cached) {
          res.setHeader("X-Cache", "HIT");
          res.setHeader("Cache-Control", "public, max-age=300");
          res.status(200).json({ ...cached, cached: true });
          return;
        }

        const bundle = await githubClient.fetchRepoActivity(owner, repo);
        const receipt = calculateRepoReceipt(bundle, canonicalTzOffsetMinutes);
        cache.set(cacheKey, receipt);

        res.setHeader("X-Cache", "MISS");
        res.setHeader("Cache-Control", "public, max-age=300");
        res.status(200).json(receipt);
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    "/:username",
    async (
      req: Request,
      res: Response<ReceiptData>,
      next: NextFunction
    ): Promise<void> => {
      try {
        const username = validateUsername(req.params.username);
        const tzOffset = validateTzOffset(req.query.tzOffset);
        const canonicalTzOffsetMinutes =
          getCanonicalTimezoneOffsetMinutes(tzOffset);
        const cacheKey = buildUserCacheKey(username, tzOffset);

        const cached = cache.get(cacheKey);
        if (cached) {
          res.setHeader("X-Cache", "HIT");
          res.setHeader("Cache-Control", "public, max-age=300");
          res.status(200).json({ ...cached, cached: true });
          return;
        }

        const bundle = await githubClient.fetchUserActivity(username);
        const receipt = calculateUserReceipt(bundle, canonicalTzOffsetMinutes);
        cache.set(cacheKey, receipt);

        res.setHeader("X-Cache", "MISS");
        res.setHeader("Cache-Control", "public, max-age=300");
        res.status(200).json(receipt);
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
