const GITHUB_USERNAME_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const GITHUB_REPO_REGEX = /^[a-zA-Z0-9._-]{1,100}$/;

export type NormalizedGitHubTarget =
  | {
      ok: true;
      mode: "user";
      username: string;
      canonicalQuery: string;
      displayInput: string;
    }
  | {
      ok: true;
      mode: "repo";
      owner: string;
      repo: string;
      canonicalQuery: string;
      displayInput: string;
    }
  | {
      ok: false;
      message: string;
    };

function isValidUsername(value: string): boolean {
  return GITHUB_USERNAME_REGEX.test(value) && !value.includes("--");
}

function isValidRepoName(value: string): boolean {
  return value !== "." && value !== ".." && GITHUB_REPO_REGEX.test(value);
}

const INVALID_INPUT_MESSAGE =
  "That doesn't look like a valid GitHub username or owner/repo URL. Try something like 'torvalds' or 'facebook/react'.";

export function normalizeGitHubInput(raw: string): NormalizedGitHubTarget {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      message:
        "Enter a GitHub username or owner/repo URL (like 'torvalds' or 'facebook/react').",
    };
  }

  if (/\s/.test(trimmed)) {
    return { ok: false, message: INVALID_INPUT_MESSAGE };
  }

  const looksLikeUrl =
    /^https?:\/\//i.test(trimmed) ||
    /^(?:www\.)?github\.com(?:\/|$)/i.test(trimmed);

  if (looksLikeUrl) {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;

    let parsed: URL;
    try {
      parsed = new URL(withProtocol);
    } catch {
      return { ok: false, message: INVALID_INPUT_MESSAGE };
    }

    const host = parsed.hostname.toLowerCase();
    if (host !== "github.com" && host !== "www.github.com") {
      return {
        ok: false,
        message:
          "That URL isn't on github.com. Paste a GitHub profile or repository URL, or just type a username.",
      };
    }

    const segments = parsed.pathname
      .split("/")
      .map((segment) => segment.trim())
      .filter(Boolean);

    if (segments.length === 0) {
      return { ok: false, message: INVALID_INPUT_MESSAGE };
    }

    if (segments[0].toLowerCase() === "orgs" && segments.length >= 2) {
      const orgName = segments[1];
      if (!isValidUsername(orgName)) {
        return { ok: false, message: INVALID_INPUT_MESSAGE };
      }
      return {
        ok: true,
        mode: "user",
        username: orgName,
        canonicalQuery: orgName,
        displayInput: orgName,
      };
    }

    if (segments.length === 1) {
      const username = segments[0];
      if (!isValidUsername(username)) {
        return { ok: false, message: INVALID_INPUT_MESSAGE };
      }
      return {
        ok: true,
        mode: "user",
        username,
        canonicalQuery: username,
        displayInput: username,
      };
    }

    const owner = segments[0];
    const repo = segments[1].replace(/\.git$/i, "");
    if (!isValidUsername(owner) || !isValidRepoName(repo)) {
      return { ok: false, message: INVALID_INPUT_MESSAGE };
    }

    return {
      ok: true,
      mode: "repo",
      owner,
      repo,
      canonicalQuery: `${owner}/${repo}`,
      displayInput: `${owner}/${repo}`,
    };
  }

  const strippedSlashes = trimmed.replace(/^\/+|\/+$/g, "");
  if (!strippedSlashes) {
    return { ok: false, message: INVALID_INPUT_MESSAGE };
  }

  const parts = strippedSlashes.split("/");
  if (parts.length === 1) {
    const username = parts[0].startsWith("@") ? parts[0].slice(1) : parts[0];
    if (!isValidUsername(username)) {
      return { ok: false, message: INVALID_INPUT_MESSAGE };
    }
    return {
      ok: true,
      mode: "user",
      username,
      canonicalQuery: username,
      displayInput: username,
    };
  }

  if (parts.length === 2) {
    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, "");
    if (!isValidUsername(owner) || !isValidRepoName(repo)) {
      return { ok: false, message: INVALID_INPUT_MESSAGE };
    }
    return {
      ok: true,
      mode: "repo",
      owner,
      repo,
      canonicalQuery: `${owner}/${repo}`,
      displayInput: `${owner}/${repo}`,
    };
  }

  return { ok: false, message: INVALID_INPUT_MESSAGE };
}
