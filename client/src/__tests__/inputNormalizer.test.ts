import { describe, expect, it } from "vitest";
import { normalizeGitHubInput } from "../lib/inputNormalizer";

describe("normalizeGitHubInput", () => {
  it("normalizes user handles and profile URLs", () => {
    expect(normalizeGitHubInput("torvalds")).toEqual({
      ok: true,
      mode: "user",
      username: "torvalds",
      canonicalQuery: "torvalds",
      displayInput: "torvalds",
    });

    expect(normalizeGitHubInput("  @gaearon  ")).toEqual({
      ok: true,
      mode: "user",
      username: "gaearon",
      canonicalQuery: "gaearon",
      displayInput: "gaearon",
    });

    expect(normalizeGitHubInput("https://github.com/sindresorhus/")).toEqual({
      ok: true,
      mode: "user",
      username: "sindresorhus",
      canonicalQuery: "sindresorhus",
      displayInput: "sindresorhus",
    });

    expect(
      normalizeGitHubInput("http://www.github.com/octocat?tab=repositories")
    ).toEqual({
      ok: true,
      mode: "user",
      username: "octocat",
      canonicalQuery: "octocat",
      displayInput: "octocat",
    });

    expect(normalizeGitHubInput("github.com/vercel")).toEqual({
      ok: true,
      mode: "user",
      username: "vercel",
      canonicalQuery: "vercel",
      displayInput: "vercel",
    });

    expect(normalizeGitHubInput("https://github.com/orgs/vercel")).toEqual({
      ok: true,
      mode: "user",
      username: "vercel",
      canonicalQuery: "vercel",
      displayInput: "vercel",
    });
  });

  it("normalizes owner/repo slugs and repository URLs with extra paths", () => {
    expect(normalizeGitHubInput("facebook/react")).toEqual({
      ok: true,
      mode: "repo",
      owner: "facebook",
      repo: "react",
      canonicalQuery: "facebook/react",
      displayInput: "facebook/react",
    });

    expect(normalizeGitHubInput("facebook/react.git")).toEqual({
      ok: true,
      mode: "repo",
      owner: "facebook",
      repo: "react",
      canonicalQuery: "facebook/react",
      displayInput: "facebook/react",
    });

    expect(
      normalizeGitHubInput("https://github.com/facebook/react/issues")
    ).toEqual({
      ok: true,
      mode: "repo",
      owner: "facebook",
      repo: "react",
      canonicalQuery: "facebook/react",
      displayInput: "facebook/react",
    });

    expect(
      normalizeGitHubInput("https://github.com/vercel/next.js/tree/canary")
    ).toEqual({
      ok: true,
      mode: "repo",
      owner: "vercel",
      repo: "next.js",
      canonicalQuery: "vercel/next.js",
      displayInput: "vercel/next.js",
    });
  });

  it("rejects non-GitHub URLs, empty inputs, and invalid handles", () => {
    const invalidInputs = [
      "",
      "   ",
      "bad--user",
      "-leading",
      "trailing-",
      "https://google.com/torvalds",
      "../etc",
      "a b",
      "owner/repo/extra/path",
    ];

    for (const raw of invalidInputs) {
      const result = normalizeGitHubInput(raw);
      expect(result.ok).toBe(false);
    }
  });
});
