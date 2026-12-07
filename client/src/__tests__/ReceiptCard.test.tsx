import { render, screen } from "@testing-library/react";
import type { ReceiptData } from "@commitreceipt/shared";
import { describe, expect, it } from "vitest";
import { ReceiptCard } from "../components/ReceiptCard";
import { SAMPLE_RECEIPT } from "../lib/sampleReceipt";

function formatExpectedLocalDate(isoString: string): string {
  const parsed = new Date(isoString);
  const yyyy = parsed.getFullYear();
  const mm = String(parsed.getMonth() + 1).padStart(2, "0");
  const dd = String(parsed.getDate()).padStart(2, "0");
  const hh = String(parsed.getHours()).padStart(2, "0");
  const min = String(parsed.getMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

describe("ReceiptCard", () => {
  it("renders sample receipt with badge, SAMPLE PREVIEW date, metrics, barcode SVG, watermark, and zero img tags", () => {
    const { container } = render(<ReceiptCard receipt={SAMPLE_RECEIPT} />);

    expect(screen.getByText("*** SAMPLE RECEIPT ***")).toBeInTheDocument();
    expect(screen.getByText("DATE: SAMPLE PREVIEW")).toBeInTheDocument();
    expect(screen.queryByText(/1970-01-01|2026-12-07/)).not.toBeInTheDocument();
    expect(screen.getByText("COMMITRECEIPT.LABS")).toBeInTheDocument();
    expect(screen.getByText("CUSTOMER: @torvalds")).toBeInTheDocument();
    expect(screen.getByText("TOTAL MRR")).toBeInTheDocument();
    expect(screen.getByText("$0.00")).toBeInTheDocument();
    expect(
      screen.getByText("[ DIAGNOSIS: ACCIDENTAL OPEN-SOURCE CELEBRITY ]")
    ).toBeInTheDocument();
    expect(screen.getByText(SAMPLE_RECEIPT.barcodeCode)).toBeInTheDocument();
    expect(screen.getByText("commit-receipt.vercel.app")).toBeInTheDocument();

    // Ensure zero external <img> tags inside receipt DOM (CORS-safe PNG export)
    expect(container.querySelectorAll("img")).toHaveLength(0);
    // Ensure deterministic barcode SVG bars rendered
    expect(container.querySelectorAll("rect").length).toBeGreaterThan(20);
  });

  it("renders live Repo Mode receipt without sample badge", () => {
    const repoReceipt: ReceiptData = {
      mode: "repo",
      receiptNumber: "CR-1B2C",
      generatedAt: "2026-12-07T20:15:00.000Z",
      cached: false,
      dataSourceMode: "rest-only",
      dataScopeNote: "PUBLIC REPO · LAST 100 COMMITS",
      subject: {
        displayName: "facebook/react",
        handle: "facebook/react",
        slug: "facebook-react",
        profileUrl: "https://github.com/facebook/react",
      },
      metrics: [
        { key: "starsEarned", label: "STARS EARNED", displayValue: "230,000", numericValue: 230000 },
        { key: "forks", label: "FORKS", displayValue: "47,000", numericValue: 47000 },
        { key: "openIssues", label: "OPEN ISSUES", displayValue: "910", numericValue: 910 },
        { key: "commits", label: "RECENT COMMITS", displayValue: "100+", numericValue: 100 },
      ],
      totals: {
        subtotalHours: 515,
        subtotalDisplay: "515 HRS",
        taxLabel: "IMPOSTER SYNDROME TAX",
        taxDisplay: "100%",
        totalMrrDisplay: "$0.00",
      },
      diagnosis: "ACCIDENTAL OPEN-SOURCE CELEBRITY",
      barcodeCode: "04 2026 1111 0000 0000",
      shareSummary: "facebook/react CommitReceipt",
    };

    render(<ReceiptCard receipt={repoReceipt} />);

    expect(screen.queryByText("*** SAMPLE RECEIPT ***")).not.toBeInTheDocument();
    expect(
      screen.getByText(
        `DATE: ${formatExpectedLocalDate("2026-12-07T20:15:00.000Z")}`
      )
    ).toBeInTheDocument();
    expect(screen.getByText("REPO: facebook/react")).toBeInTheDocument();
    expect(screen.getByText("FORKS")).toBeInTheDocument();
    expect(screen.getByText("47,000")).toBeInTheDocument();
    expect(screen.getByText("100+")).toBeInTheDocument();
  });

  it("renders a neutral fallback instead of a fabricated date when a real receipt has an invalid timestamp", () => {
    const invalidDateReceipt: ReceiptData = {
      ...SAMPLE_RECEIPT,
      isSample: false,
      generatedAt: "not-a-valid-timestamp",
    };

    const { rerender } = render(<ReceiptCard receipt={invalidDateReceipt} />);
    expect(screen.getByText("DATE: UNAVAILABLE")).toBeInTheDocument();
    expect(screen.queryByText(/2026-12-07/)).not.toBeInTheDocument();
    expect(screen.queryByText(/\d{4}-\d{2}-\d{2}/)).not.toBeInTheDocument();

    rerender(
      <ReceiptCard
        receipt={{
          ...invalidDateReceipt,
          generatedAt: "   ",
        }}
      />
    );
    expect(screen.getByText("DATE: UNAVAILABLE")).toBeInTheDocument();
    expect(screen.queryByText(/\d{4}-\d{2}-\d{2}/)).not.toBeInTheDocument();
  });
});
