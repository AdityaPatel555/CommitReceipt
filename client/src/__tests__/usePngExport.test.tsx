import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { toPng } from "html-to-image";
import { sanitizeReceiptFilename, usePngExport } from "../hooks/usePngExport";

vi.mock("html-to-image", () => ({
  toPng: vi.fn(),
}));

describe("usePngExport", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sanitizes filenames cleanly", () => {
    expect(sanitizeReceiptFilename("TorValds")).toBe("commitreceipt-torvalds.png");
    expect(sanitizeReceiptFilename("facebook/react")).toBe(
      "commitreceipt-facebook-react.png"
    );
  });

  it("calls toPng with pixelRatio: 2 and triggers download", async () => {
    vi.mocked(toPng).mockResolvedValue("data:image/png;base64,fake");

    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    const node = document.createElement("div");
    const { result } = renderHook(() => usePngExport());

    await act(async () => {
      await result.current.exportPng(node, "facebook/react");
    });

    expect(toPng).toHaveBeenCalledWith(node, {
      pixelRatio: 2,
      cacheBust: true,
      backgroundColor: "#E8E4DA",
    });
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(result.current.exportStatus).toBe("saved");
    expect(result.current.exportError).toBeNull();

    clickSpy.mockRestore();
  });

  it("shows fallback tip when toPng fails", async () => {
    vi.mocked(toPng).mockRejectedValue(new Error("Canvas tainted"));

    const node = document.createElement("div");
    const { result } = renderHook(() => usePngExport());

    await act(async () => {
      await result.current.exportPng(node, "torvalds");
    });

    expect(result.current.exportStatus).toBe("error");
    expect(result.current.exportError).toMatch(/screenshot/i);
  });
});
