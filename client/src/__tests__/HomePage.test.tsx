import { StrictMode } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReceiptData } from "@commitreceipt/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";

function createLiveReceipt(slug: string): ReceiptData {
  return {
    mode: "user",
    receiptNumber: "CR-99AA",
    generatedAt: "2026-12-07T21:00:00.000Z",
    cached: false,
    dataSourceMode: "rest-only",
    dataScopeNote: "PUBLIC GITHUB DATA · LAST 90D EVENTS",
    subject: {
      displayName: slug,
      handle: `@${slug}`,
      slug,
      profileUrl: `https://github.com/${slug}`,
    },
    metrics: [
      { key: "publicRepos", label: "PUBLIC REPOS", displayValue: "14", numericValue: 14 },
      { key: "starsEarned", label: "STARS EARNED", displayValue: "120", numericValue: 120 },
      { key: "topLanguage", label: "TOP LANGUAGE", displayValue: "TypeScript", numericValue: null },
      { key: "commits", label: "RECENT COMMITS", displayValue: "88", numericValue: 88 },
      { key: "afterMidnight", label: "AFTER MIDNIGHT (00-05)", displayValue: "12", numericValue: 12 },
      { key: "weekendCommits", label: "WEEKEND COMMITS", displayValue: "19", numericValue: 19 },
      { key: "longestStreak", label: "LONGEST STREAK", displayValue: "6 DAYS", numericValue: 6 },
      { key: "estimatedCoffees", label: "EST. COFFEES", displayValue: "46 CUPS", numericValue: 46 },
    ],
    totals: {
      subtotalHours: 68,
      subtotalDisplay: "68 HRS",
      taxLabel: "IMPOSTER SYNDROME TAX",
      taxDisplay: "100%",
      totalMrrDisplay: "$0.00",
    },
    diagnosis: "CERTIFIED NOCTURNAL BUG FACTORY",
    barcodeCode: "04 2026 4242 0000 0000",
    shareSummary: `My GitHub CommitReceipt: 88 commits, 12 after midnight, 46 coffees, and $0.00 MRR.`,
  };
}

describe("HomePage interactive flows", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    window.history.pushState({}, "", "/");
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("renders badged sample receipt on load without calling receipt API", () => {
    const fetchSpy = vi.fn<typeof fetch>(
      async () => new Response(JSON.stringify({ status: "ok" }), { status: 200 })
    );
    globalThis.fetch = fetchSpy;

    render(<App />);

    expect(screen.getByText("*** SAMPLE RECEIPT ***")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "@torvalds" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "@gaearon" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "@sindresorhus" })).toBeInTheDocument();

    // Only warm-up /api/health should be called on mount
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(String(fetchSpy.mock.calls[0][0])).toContain("/api/health");
  });

  it("rejects invalid inputs client-side without calling backend", async () => {
    const fetchSpy = vi.fn(async () => new Response("{}", { status: 200 }));
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    render(<App />);
    const input = screen.getByLabelText(/github username or repository url/i);
    fireEvent.change(input, { target: { value: "bad--user" } });
    fireEvent.submit(input.closest("form")!);

    expect(await screen.findByText(/receipt printer jam/i)).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(1); // Only initial /api/health
  });

  it("fetches live receipt via quick-try pill, updates URL, and supports X share & copy link", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const liveData = createLiveReceipt("gaearon");
    const fetchSpy = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/health")) {
        return new Response(JSON.stringify({ status: "ok" }), { status: 200 });
      }
      if (url.includes("/api/receipt/gaearon")) {
        return new Response(JSON.stringify(liveData), { status: 200 });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "@gaearon" }));

    await waitFor(() => {
      expect(screen.getByText("CUSTOMER: @gaearon")).toBeInTheDocument();
    });

    expect(screen.queryByText("*** SAMPLE RECEIPT ***")).not.toBeInTheDocument();
    expect(window.location.search).toBe("?u=gaearon");

    const xLink = screen.getByRole("link", { name: /share on x/i });
    const href = xLink.getAttribute("href") ?? "";
    expect(href).toContain("https://twitter.com/intent/tweet");
    expect(href).toContain(encodeURIComponent("?u=gaearon"));

    fireEvent.click(screen.getByRole("button", { name: /copy link/i }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(
        expect.stringContaining("/?u=gaearon")
      );
      expect(screen.getByText("Copied!")).toBeInTheDocument();
    });
  });

  it("auto-fetches when visiting deep link /?u=octocat", async () => {
    window.history.pushState({}, "", "/?u=octocat");
    const octocatData = createLiveReceipt("octocat");

    const fetchSpy = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/health")) {
        return new Response(JSON.stringify({ status: "ok" }), { status: 200 });
      }
      if (url.includes("/api/receipt/octocat")) {
        return new Response(JSON.stringify(octocatData), { status: 200 });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    render(
      <StrictMode>
        <App />
      </StrictMode>
    );

    await waitFor(() => {
      expect(screen.getByText("CUSTOMER: @octocat")).toBeInTheDocument();
    });
    expect(screen.queryByText("*** SAMPLE RECEIPT ***")).not.toBeInTheDocument();
  });

  it("shows 3.5s cold-start message while waiting and preserves input on 404 error", async () => {
    vi.useFakeTimers();

    let rejectOrResolve!: (res: Response) => void;
    const pendingPromise = new Promise<Response>((resolve) => {
      rejectOrResolve = resolve;
    });

    const fetchSpy = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/health")) {
        return Promise.resolve(new Response("{}", { status: 200 }));
      }
      return pendingPromise;
    });
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    render(<App />);
    const input = screen.getByLabelText(/github username or repository url/i) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "ghost-user-404" } });
    fireEvent.submit(input.closest("form")!);

    expect(screen.getByText("Printing thermal receipt...")).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(3600);
    });

    expect(
      screen.getByText(/waking up the thermal printer/i)
    ).toBeInTheDocument();

    await act(async () => {
      rejectOrResolve(
        new Response(
          JSON.stringify({
            error: {
              code: "NOT_FOUND",
              message: "Not found",
              retryAfterSeconds: null,
            },
          }),
          { status: 404 }
        )
      );
    });

    expect(
      screen.getByText(/couldn't find that github profile or public repo/i)
    ).toBeInTheDocument();
    expect(input.value).toBe("ghost-user-404");
  });

  it("supports Repo Mode deep link and enforces 429 rate-limit cooldown countdown", async () => {
    window.history.pushState({}, "", "/?repo=vercel/next.js");
    const repoData: ReceiptData = {
      ...createLiveReceipt("vercel-next.js"),
      mode: "repo",
      dataScopeNote: "PUBLIC REPO · LAST 100 COMMITS",
      subject: {
        displayName: "vercel/next.js",
        handle: "vercel/next.js",
        slug: "vercel-next.js",
        profileUrl: "https://github.com/vercel/next.js",
      },
      metrics: [
        { key: "starsEarned", label: "STARS EARNED", displayValue: "144,000", numericValue: 144000 },
        { key: "forks", label: "FORKS", displayValue: "32,000", numericValue: 32000 },
        { key: "openIssues", label: "OPEN ISSUES", displayValue: "4,100", numericValue: 4100 },
        { key: "commits", label: "RECENT COMMITS", displayValue: "100+", numericValue: 100 },
      ],
    };

    const fetchSpy = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/health")) {
        return new Response(JSON.stringify({ status: "ok" }), { status: 200 });
      }
      if (url.includes("/api/receipt/repo/vercel/next.js")) {
        return new Response(JSON.stringify(repoData), { status: 200 });
      }
      if (url.includes("/api/receipt/spammer")) {
        return new Response(
          JSON.stringify({
            error: {
              code: "RATE_LIMITED",
              message: "Rate limited",
              retryAfterSeconds: 2,
            },
          }),
          { status: 429 }
        );
      }
      throw new Error(`Unexpected URL: ${url}`);
    });
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText("REPO: vercel/next.js")).toBeInTheDocument();
    });

    const input = screen.getByLabelText(/github username or repository url/i);
    fireEvent.change(input, { target: { value: "spammer" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText(/easy there, speed printer/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /wait 2s/i })).toBeDisabled();
    });
  });

  it("keeps ShareBar buttons outside the exported receipt card element", () => {
    globalThis.fetch = vi.fn(
      async () => new Response("{}", { status: 200 })
    ) as unknown as typeof fetch;

    render(<App />);

    const receiptArticle = screen.getByRole("article", {
      name: /thermal receipt for @torvalds/i,
    });
    const exportWrapper = receiptArticle.parentElement!;
    const downloadBtn = screen.getByRole("button", { name: /download png/i });
    const shareXLink = screen.getByRole("link", { name: /share on x/i });
    const copyBtn = screen.getByRole("button", { name: /copy link/i });

    expect(exportWrapper.contains(downloadBtn)).toBe(false);
    expect(exportWrapper.contains(shareXLink)).toBe(false);
    expect(exportWrapper.contains(copyBtn)).toBe(false);
  });
});
