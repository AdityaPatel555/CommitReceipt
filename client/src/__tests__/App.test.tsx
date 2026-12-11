import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import {
  DEFAULT_GITHUB_REPO_URL,
  DEFAULT_PORTFOLIO_URL,
  buildAppConfig,
  resolveHttpUrl,
} from "../lib/config";

describe("App routing, Footer attribution, and LabsPage", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("renders external portfolio link and GitHub Star CTA in the HomePage footer", () => {
    globalThis.fetch = vi.fn(
      async () => new Response("{}", { status: 200 })
    ) as unknown as typeof fetch;

    window.history.pushState({}, "", "/");
    render(<App />);

    expect(
      screen.getByRole("heading", { name: /print your github suffering/i })
    ).toBeInTheDocument();

    expect(screen.getByText("Enjoying CommitReceipt?")).toBeInTheDocument();
    expect(
      screen.getByText(/give this project a star on github/i)
    ).toBeInTheDocument();

    const portfolioLink = screen.getByRole("link", {
      name: /more work by boopbit\.me/i,
    });
    expect(portfolioLink).toHaveAttribute("href", DEFAULT_PORTFOLIO_URL);
    expect(portfolioLink).toHaveAttribute("target", "_blank");
    expect(portfolioLink).toHaveAttribute("rel", "noopener noreferrer");

    const starLink = screen.getByRole("link", { name: /star on github/i });
    expect(starLink).toHaveAttribute("href", DEFAULT_GITHUB_REPO_URL);
    expect(starLink).toHaveAttribute("target", "_blank");
    expect(starLink).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("renders /labs as an honest creator-discovery page without fabricated projects and navigates back", () => {
    globalThis.fetch = vi.fn(
      async () => new Response("{}", { status: 200 })
    ) as unknown as typeof fetch;

    window.history.pushState({}, "", "/labs");
    render(<App />);

    expect(screen.getByRole("heading", { name: /labs/i })).toBeInTheDocument();
    expect(screen.getByText("CommitReceipt")).toBeInTheDocument();

    expect(screen.queryByText("AmICited")).not.toBeInTheDocument();
    expect(screen.queryByText("SaaS Graveyard")).not.toBeInTheDocument();
    expect(screen.queryByText("HandoffPage")).not.toBeInTheDocument();

    const portfolioLink = screen.getByRole("link", {
      name: /explore boopbit\.me's personal portfolio website/i,
    });
    expect(portfolioLink).toHaveAttribute("href", DEFAULT_PORTFOLIO_URL);
    expect(portfolioLink).toHaveAttribute("target", "_blank");
    expect(portfolioLink).toHaveAttribute("rel", "noopener noreferrer");

    const starLink = screen.getByRole("link", { name: /star on github/i });
    expect(starLink).toHaveAttribute("href", DEFAULT_GITHUB_REPO_URL);
    expect(starLink).toHaveAttribute("target", "_blank");
    expect(starLink).toHaveAttribute("rel", "noopener noreferrer");

    fireEvent.click(
      screen.getByRole("link", { name: /back to commitreceipt/i })
    );
    expect(
      screen.getByRole("heading", { name: /print your github suffering/i })
    ).toBeInTheDocument();
  });
});

describe("appConfig URL resolution", () => {
  it("uses configured HTTP(S) portfolio and repository URLs and rejects unsafe schemes", () => {
    expect(
      resolveHttpUrl("javascript:alert(1)", DEFAULT_PORTFOLIO_URL)
    ).toBe(DEFAULT_PORTFOLIO_URL);

    const customConfig = buildAppConfig({
      VITE_PORTFOLIO_URL: "https://example.com/portfolio",
      VITE_GITHUB_REPO_URL: "https://github.com/example/CommitReceipt",
    });

    expect(customConfig.portfolioUrl).toBe("https://example.com/portfolio");
    expect(customConfig.githubRepoUrl).toBe(
      "https://github.com/example/CommitReceipt"
    );
  });

  it("falls back to VITE_LABS_URL when VITE_PORTFOLIO_URL is unset, and defaults otherwise", () => {
    const labsOverride = buildAppConfig({
      VITE_LABS_URL: "https://legacy-portfolio.example.com/",
    });
    expect(labsOverride.portfolioUrl).toBe(
      "https://legacy-portfolio.example.com/"
    );

    const defaults = buildAppConfig({});
    expect(defaults.portfolioUrl).toBe(DEFAULT_PORTFOLIO_URL);
    expect(defaults.githubRepoUrl).toBe(DEFAULT_GITHUB_REPO_URL);
  });
});
