import { describe, expect, it } from "vitest";
import { AppError } from "../utils/errors.js";
import {
  validateRepoParams,
  validateTzOffset,
  validateUsername,
} from "../utils/inputParser.js";

describe("inputParser", () => {
  describe("validateUsername", () => {
    it("accepts valid single-char, 39-char, and hyphenated GitHub handles", () => {
      expect(validateUsername("a")).toBe("a");
      expect(validateUsername("torvalds")).toBe("torvalds");
      expect(validateUsername("octo-cat-42")).toBe("octo-cat-42");
      expect(validateUsername("a".repeat(39))).toBe("a".repeat(39));
    });

    it("rejects double hyphens, edge hyphens, overlength, traversal, and injections", () => {
      const invalidCases = [
        "",
        "bad--user",
        "-leading",
        "trailing-",
        "a".repeat(40),
        "../etc",
        "foo/bar",
        "<script>alert(1)</script>",
        "user name",
        "torvalds;rm",
      ];

      for (const value of invalidCases) {
        expect(() => validateUsername(value)).toThrowError(AppError);
        try {
          validateUsername(value);
        } catch (err) {
          expect(err).toBeInstanceOf(AppError);
          expect((err as AppError).statusCode).toBe(400);
          expect((err as AppError).code).toBe("INVALID_INPUT");
        }
      }
    });
  });

  describe("validateRepoParams", () => {
    it("accepts valid owner and repository names", () => {
      expect(validateRepoParams("facebook", "react")).toEqual({
        owner: "facebook",
        repo: "react",
      });
      expect(validateRepoParams("vercel", "next.js")).toEqual({
        owner: "vercel",
        repo: "next.js",
      });
      expect(validateRepoParams("org-1", "my_repo-2.0")).toEqual({
        owner: "org-1",
        repo: "my_repo-2.0",
      });
    });

    it("rejects dot segments, invalid owners, and overlong repo names", () => {
      const invalidPairs: Array<[string, string]> = [
        ["facebook", "."],
        ["facebook", ".."],
        ["bad--owner", "react"],
        ["facebook", "a".repeat(101)],
        ["facebook", "bad/repo"],
      ];

      for (const [owner, repo] of invalidPairs) {
        expect(() => validateRepoParams(owner, repo)).toThrowError(AppError);
      }
    });
  });

  describe("validateTzOffset", () => {
    it("defaults missing values to 0 and accepts valid integer minute offsets", () => {
      expect(validateTzOffset(undefined)).toBe(0);
      expect(validateTzOffset("")).toBe(0);
      expect(validateTzOffset("0")).toBe(0);
      expect(validateTzOffset("-0")).toBe(0);
      expect(validateTzOffset("-330")).toBe(-330);
      expect(validateTzOffset("300")).toBe(300);
      expect(validateTzOffset("-720")).toBe(-720);
      expect(validateTzOffset("840")).toBe(840);
      expect(validateTzOffset(-330)).toBe(-330);
    });

    it("rejects out-of-range, float, or non-numeric timezone offsets", () => {
      const badOffsets = ["-721", "841", "12.5", "abc", "12px", ["0"]];
      for (const offset of badOffsets) {
        expect(() => validateTzOffset(offset)).toThrowError(AppError);
      }
    });
  });
});
