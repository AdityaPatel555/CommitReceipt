import fs from "node:fs";
import path from "node:path";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReceiptData } from "@commitreceipt/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { DARK_MEDIA_QUERY, THEME_STORAGE_KEY } from "../lib/theme";

type MediaChangeListener = (event: MediaQueryListEvent) => void;

function mockMatchMedia(initialDark: boolean) {
  let matches = initialDark;
  const listeners = new Set<MediaChangeListener>();

  const mediaQueryList = {
    get matches() {
      return matches;
    },
    media: DARK_MEDIA_QUERY,
    onchange: null,
    addEventListener: vi.fn((event: string, listener: MediaChangeListener) => {
      if (event === "change") {
        listeners.add(listener);
      }
    }),
    removeEventListener: vi.fn(
      (event: string, listener: MediaChangeListener) => {
        if (event === "change") {
          listeners.delete(listener);
        }
      }
    ),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(() => true),
  } as unknown as MediaQueryList;

  const matchMediaMock = vi.fn().mockImplementation(() => mediaQueryList);
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: matchMediaMock,
  });

  return {
    setSystemDark(nextDark: boolean) {
      matches = nextDark;
      const event = {
        matches: nextDark,
        media: DARK_MEDIA_QUERY,
      } as MediaQueryListEvent;
      listeners.forEach((listener) => listener(event));
    },
  };
}

function installMockLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };

  Object.defineProperty(window, "localStorage", {
    writable: true,
    configurable: true,
    value: mockStorage,
  });

  return mockStorage;
}

function createSampleLiveReceipt(slug: string): ReceiptData {
  return {
    mode: "user",
    receiptNumber: "CR-2026",
    generatedAt: "2026-12-08T00:00:00.000Z",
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
      {
        key: "publicRepos",
        label: "PUBLIC REPOS",
        displayValue: "10",
        numericValue: 10,
      },
      {
        key: "commits",
        label: "RECENT COMMITS",
        displayValue: "42",
        numericValue: 42,
      },
    ],
    totals: {
      subtotalHours: 30,
      subtotalDisplay: "30 HRS",
      taxLabel: "IMPOSTER SYNDROME TAX",
      taxDisplay: "100%",
      totalMrrDisplay: "$0.00",
    },
    diagnosis: "SHIPPING AT 2AM FOR $0.00 MRR",
    barcodeCode: "04 2026 1234 0000 0000",
    shareSummary: "My GitHub CommitReceipt: 42 commits and $0.00 MRR.",
  };
}

describe("Light / Dark Theme switching and persistence", () => {
  const originalFetch = globalThis.fetch;
  const originalMatchMedia = window.matchMedia;
  const originalLocalStorageDescriptor = Object.getOwnPropertyDescriptor(
    window,
    "localStorage"
  );

  beforeEach(() => {
    installMockLocalStorage();
    document.documentElement.classList.remove("dark");
    document.documentElement.style.colorScheme = "";
    window.history.pushState({}, "", "/");
    globalThis.fetch = vi.fn(
      async () => new Response(JSON.stringify({ status: "ok" }), { status: 200 })
    ) as unknown as typeof fetch;
  });

  afterEach(() => {
    document.documentElement.classList.remove("dark");
    document.documentElement.style.colorScheme = "";
    globalThis.fetch = originalFetch;
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    });
    if (originalLocalStorageDescriptor) {
      Object.defineProperty(
        window,
        "localStorage",
        originalLocalStorageDescriptor
      );
    } else {
      Reflect.deleteProperty(window, "localStorage");
    }
    vi.restoreAllMocks();
  });

  it("defaults to system dark preference for first-time visitors when no preference is stored", () => {
    mockMatchMedia(true);
    render(<App />);

    expect(document.documentElement).toHaveClass("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(screen.getByRole("button", { name: /dark mode/i })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(
      screen.getByRole("button", { name: /light mode/i })
    ).toHaveAttribute("aria-pressed", "false");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it("defaults to light mode when system preference is light and ignores invalid saved values", () => {
    mockMatchMedia(false);
    window.localStorage.setItem(THEME_STORAGE_KEY, "invalid-theme");

    render(<App />);

    expect(document.documentElement).not.toHaveClass("dark");
    expect(document.documentElement.style.colorScheme).toBe("light");
    expect(
      screen.getByRole("button", { name: /light mode/i })
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("restores saved preference over opposite system theme", () => {
    mockMatchMedia(false);
    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");

    render(<App />);

    expect(document.documentElement).toHaveClass("dark");
    expect(screen.getByRole("button", { name: /dark mode/i })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("toggles between light and dark, persists to localStorage, and syncs across routes", () => {
    mockMatchMedia(false);
    const { unmount } = render(<App />);

    const darkButton = screen.getByRole("button", { name: /dark mode/i });
    const lightButton = screen.getByRole("button", { name: /light mode/i });

    expect(lightButton).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(darkButton);

    expect(document.documentElement).toHaveClass("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(darkButton).toHaveAttribute("aria-pressed", "true");
    expect(lightButton).toHaveAttribute("aria-pressed", "false");

    // Simulated reload: unmount and re-render should restore Dark Mode
    unmount();
    const reloadRender = render(<App />);
    expect(document.documentElement).toHaveClass("dark");
    expect(screen.getByRole("button", { name: /dark mode/i })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    // Navigate to /labs and verify theme toggle works there too
    window.history.pushState({}, "", "/labs");
    reloadRender.unmount();
    render(<App />);
    expect(document.documentElement).toHaveClass("dark");

    fireEvent.click(screen.getByRole("button", { name: /light mode/i }));
    expect(document.documentElement).not.toHaveClass("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });

  it("follows system preference changes only until the user makes a manual choice", () => {
    const media = mockMatchMedia(false);
    render(<App />);

    expect(document.documentElement).not.toHaveClass("dark");

    act(() => {
      media.setSystemDark(true);
    });
    expect(document.documentElement).toHaveClass("dark");

    // Manual override pins Light Mode even if system changes again
    fireEvent.click(screen.getByRole("button", { name: /light mode/i }));
    expect(document.documentElement).not.toHaveClass("dark");

    act(() => {
      media.setSystemDark(false);
      media.setSystemDark(true);
    });
    expect(document.documentElement).not.toHaveClass("dark");
  });

  it("preserves user input, live receipt data, and thermal-paper receipt styling across theme toggles", async () => {
    mockMatchMedia(false);
    const liveReceipt = createSampleLiveReceipt("gaearon");
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/health")) {
        return new Response(JSON.stringify({ status: "ok" }), { status: 200 });
      }
      if (url.includes("/api/receipt/gaearon")) {
        return new Response(JSON.stringify(liveReceipt), { status: 200 });
      }
      throw new Error(`Unexpected URL: ${url}`);
    }) as unknown as typeof fetch;

    render(<App />);

    const input = screen.getByLabelText(
      /github username or repository url/i
    ) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "gaearon" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("CUSTOMER: @gaearon")).toBeInTheDocument();
    });

    // Type unsaved text in input to verify draft input state is also preserved
    fireEvent.change(input, { target: { value: "torvalds" } });

    fireEvent.click(screen.getByRole("button", { name: /dark mode/i }));
    expect(document.documentElement).toHaveClass("dark");
    expect(input.value).toBe("torvalds");
    expect(screen.getByText("CUSTOMER: @gaearon")).toBeInTheDocument();

    // Receipt card must retain thermal-paper surface and warm paper SVG edges in dark mode
    const receiptArticle = screen.getByRole("article", {
      name: /thermal receipt for @gaearon/i,
    });
    expect(receiptArticle).toHaveClass("text-[#1A1A1A]");
    const sawtoothPaths = receiptArticle.querySelectorAll("svg path");
    expect(sawtoothPaths.length).toBeGreaterThanOrEqual(2);
    expect(sawtoothPaths[0]).toHaveAttribute("fill", "#F7F5EE");
    expect(sawtoothPaths[1]).toHaveAttribute("fill", "#F7F5EE");

    fireEvent.click(screen.getByRole("button", { name: /light mode/i }));
    expect(document.documentElement).not.toHaveClass("dark");
    expect(input.value).toBe("torvalds");
    expect(screen.getByText("CUSTOMER: @gaearon")).toBeInTheDocument();
  });

  it("includes an inline pre-paint theme initialization script in index.html", () => {
    const htmlPath = path.resolve(__dirname, "../../index.html");
    const html = fs.readFileSync(htmlPath, "utf8");
    const scriptMatch = html.match(/<script>\s*([\s\S]*?)\s*<\/script>/);
    expect(scriptMatch).not.toBeNull();

    const scriptBody = scriptMatch![1];
    expect(scriptBody).toContain(THEME_STORAGE_KEY);
    expect(scriptBody).toContain("prefers-color-scheme: dark");

    // Verify pre-paint script applies dark mode when system prefers dark
    mockMatchMedia(true);
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");
    new Function(scriptBody)();
    expect(document.documentElement).toHaveClass("dark");

    // Verify pre-paint script respects saved light override
    window.localStorage.setItem(THEME_STORAGE_KEY, "light");
    new Function(scriptBody)();
    expect(document.documentElement).not.toHaveClass("dark");
  });
});
