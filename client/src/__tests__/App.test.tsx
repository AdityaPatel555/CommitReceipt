import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";

describe("App routing and LabsPage", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("navigates from HomePage footer to /labs and back", () => {
    globalThis.fetch = vi.fn(
      async () => new Response("{}", { status: 200 })
    ) as unknown as typeof fetch;

    window.history.pushState({}, "", "/");
    render(<App />);

    expect(
      screen.getByRole("heading", { name: /print your github suffering/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: /see my other tools/i }));

    expect(screen.getByRole("heading", { name: /labs/i })).toBeInTheDocument();
    expect(screen.getByText("CommitReceipt")).toBeInTheDocument();
    expect(screen.getByText("AmICited")).toBeInTheDocument();
    expect(screen.getByText("SaaS Graveyard")).toBeInTheDocument();
    expect(screen.getByText("HandoffPage")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("link", { name: /back to commitreceipt/i })
    );
    expect(
      screen.getByRole("heading", { name: /print your github suffering/i })
    ).toBeInTheDocument();
  });
});
