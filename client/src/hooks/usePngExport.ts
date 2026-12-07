import { toPng } from "html-to-image";
import { useCallback, useEffect, useRef, useState } from "react";

export type PngExportStatus = "idle" | "rendering" | "saved" | "error";

export interface UsePngExportResult {
  isExporting: boolean;
  exportStatus: PngExportStatus;
  exportError: string | null;
  exportPng: (element: HTMLElement | null, slug: string) => Promise<void>;
  clearExportError: () => void;
}

export function sanitizeReceiptFilename(slug: string): string {
  const cleaned = slug
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `commitreceipt-${cleaned || "github"}.png`;
}

export function usePngExport(): UsePngExportResult {
  const [exportStatus, setExportStatus] = useState<PngExportStatus>("idle");
  const [exportError, setExportError] = useState<string | null>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const clearExportError = useCallback(() => {
    setExportError(null);
    setExportStatus("idle");
  }, []);

  const exportPng = useCallback(
    async (element: HTMLElement | null, slug: string) => {
      if (!element) {
        return;
      }

      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }

      setExportStatus("rendering");
      setExportError(null);

      try {
        if (typeof document !== "undefined" && document.fonts?.ready) {
          await document.fonts.ready;
        }

        const dataUrl = await toPng(element, {
          pixelRatio: 2,
          cacheBust: true,
          backgroundColor: "#E8E4DA",
        });

        const anchor = document.createElement("a");
        anchor.download = sanitizeReceiptFilename(slug);
        anchor.href = dataUrl;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();

        setExportStatus("saved");
        resetTimerRef.current = setTimeout(() => {
          setExportStatus("idle");
        }, 2000);
      } catch {
        setExportStatus("error");
        setExportError(
          "Couldn't auto-download the PNG in this browser. You can take a quick screenshot of your receipt above!"
        );
      }
    },
    []
  );

  return {
    isExporting: exportStatus === "rendering",
    exportStatus,
    exportError,
    exportPng,
    clearExportError,
  };
}
