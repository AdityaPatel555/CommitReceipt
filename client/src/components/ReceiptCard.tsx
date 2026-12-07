import type { ReceiptData } from "@commitreceipt/shared";
import { appConfig } from "../lib/config";
import { Barcode } from "./Barcode";

interface ReceiptCardProps {
  receipt: ReceiptData;
  dimmed?: boolean;
  animateKey?: string;
}

const SAWTOOTH_COUNT = 20;
const SAWTOOTH_WIDTH = 360;
const STEP = SAWTOOTH_WIDTH / SAWTOOTH_COUNT;

function buildTopSawtoothPath(): string {
  const points: string[] = ["M0,10"];
  for (let i = 0; i < SAWTOOTH_COUNT; i += 1) {
    const mid = i * STEP + STEP / 2;
    const end = (i + 1) * STEP;
    points.push(`L${mid},0 L${end},10`);
  }
  points.push("Z");
  return points.join(" ");
}

function buildBottomSawtoothPath(): string {
  const points: string[] = ["M0,0"];
  for (let i = 0; i < SAWTOOTH_COUNT; i += 1) {
    const mid = i * STEP + STEP / 2;
    const end = (i + 1) * STEP;
    points.push(`L${mid},10 L${end},0`);
  }
  points.push("Z");
  return points.join(" ");
}

const TOP_SAWTOOTH_PATH = buildTopSawtoothPath();
const BOTTOM_SAWTOOTH_PATH = buildBottomSawtoothPath();

function formatReceiptTimestamp(isoString: string): string {
  const trimmed = isoString.trim();
  if (!trimmed) {
    return "UNAVAILABLE";
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return "UNAVAILABLE";
  }
  const yyyy = parsed.getFullYear();
  const mm = String(parsed.getMonth() + 1).padStart(2, "0");
  const dd = String(parsed.getDate()).padStart(2, "0");
  const hh = String(parsed.getHours()).padStart(2, "0");
  const min = String(parsed.getMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export function ReceiptCard({
  receipt,
  dimmed = false,
  animateKey,
}: ReceiptCardProps) {
  const formattedDate = receipt.isSample
    ? "SAMPLE PREVIEW"
    : formatReceiptTimestamp(receipt.generatedAt);

  return (
    <article
      key={animateKey}
      aria-label={`Thermal receipt for ${receipt.subject.handle}`}
      className={`receipt-print-enter mx-auto w-full max-w-[376px] text-[#1A1A1A] transition-opacity duration-200 ${
        dimmed ? "opacity-55" : "opacity-100"
      }`}
    >
      <svg
        width="100%"
        height="10"
        viewBox="0 0 360 10"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="block w-full"
      >
        <path d={TOP_SAWTOOTH_PATH} fill="#F7F5EE" />
      </svg>

      <div className="thermal-receipt-surface px-5 py-4 text-[#1A1A1A]">
        {receipt.isSample ? (
          <div className="mb-3 border border-dashed border-[#A33217]/75 bg-[#A33217]/10 px-2 py-1 text-center text-[11px] font-bold tracking-[0.14em] text-[#A33217]">
            *** SAMPLE RECEIPT ***
          </div>
        ) : null}

        <header className="text-center">
          <h2 className="text-[18px] font-bold uppercase tracking-[0.08em] text-[#1A1A1A]">
            COMMITRECEIPT.LABS
          </h2>
          <p className="mt-0.5 text-[11px] tracking-[0.06em] text-[#57534E]">
            24/7 DEVELOPER SUFFERING
          </p>
          <p className="mt-0.5 text-[11px] tracking-[0.04em] text-[#57534E]">
            RECEIPT #{receipt.receiptNumber} · WEB
          </p>
        </header>

        <div className="my-3 border-b border-dashed border-stone-400/80" />

        <div className="space-y-1 text-[11px] tracking-[0.04em] text-[#57534E]">
          <div className="flex justify-between gap-2">
            <span>DATE: {formattedDate}</span>
            <span>MODE: {receipt.mode.toUpperCase()}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span>CASHIER: GIT-BLAME</span>
            <span>REG: #04</span>
          </div>
          <div className="truncate font-medium text-[#1A1A1A]">
            {receipt.mode === "repo" ? "REPO" : "CUSTOMER"}:{" "}
            {receipt.subject.handle}
          </div>
        </div>

        <div className="my-3 border-b border-dashed border-stone-400/80" />

        <div className="flex justify-between text-[11px] font-bold tracking-[0.08em] text-[#57534E]">
          <span>ITEM</span>
          <span>QTY</span>
        </div>

        <div className="my-2 border-b border-dashed border-stone-400/80" />

        <dl className="space-y-1.5 text-[13px] leading-[1.55]">
          {receipt.metrics.map((item) => (
            <div key={item.key} className="flex items-baseline">
              <dt className="shrink-0 text-[#1A1A1A]">{item.label}</dt>
              <span
                aria-hidden="true"
                className="mx-2 mb-[4px] flex-1 border-b border-dotted border-stone-400/60"
              />
              <dd className="shrink-0 font-bold tabular-nums text-[#1A1A1A]">
                {item.displayValue}
              </dd>
            </div>
          ))}
        </dl>

        <div className="my-3 border-b border-dashed border-stone-400/80" />

        <div className="space-y-1.5 text-[13px] leading-[1.5]">
          <div className="flex justify-between gap-2">
            <span className="text-[#1A1A1A]">SUBTOTAL</span>
            <span className="font-bold tabular-nums text-[#1A1A1A]">
              {receipt.totals.subtotalDisplay}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#57534E]">{receipt.totals.taxLabel}</span>
            <span className="font-bold tabular-nums text-[#1A1A1A]">
              {receipt.totals.taxDisplay}
            </span>
          </div>
        </div>

        <div className="my-3 border-b-2 border-double border-zinc-800" />

        <div className="flex items-baseline justify-between gap-2 text-[18px] font-bold text-[#1A1A1A]">
          <span>TOTAL MRR</span>
          <span className="tabular-nums">{receipt.totals.totalMrrDisplay}</span>
        </div>

        <div className="my-3 border-b-2 border-double border-zinc-800" />

        <div className="border border-zinc-800/75 bg-black/[0.03] px-2.5 py-2 text-center text-[11px] font-bold tracking-[0.05em] text-[#1A1A1A]">
          [ DIAGNOSIS: {receipt.diagnosis} ]
        </div>

        <div className="my-3 border-b border-dashed border-stone-400/80" />

        <Barcode seed={receipt.subject.slug} code={receipt.barcodeCode} />

        <footer className="mt-4 space-y-1 text-center">
          <p className="text-[11px] font-bold tracking-[0.06em] text-[#1A1A1A]">
            THANK YOU FOR SHIPPING AT 2 AM!
          </p>
          <p className="text-[11px] tracking-[0.04em] text-[#57534E]">
            NO REFUNDS ON WASTED WEEKENDS.
          </p>
          <p className="pt-1 text-[10px] tracking-[0.05em] text-[#57534E]">
            {receipt.dataScopeNote}
          </p>
          <p className="text-[10px] font-medium tracking-[0.08em] text-[#57534E]">
            {appConfig.watermarkDomain}
          </p>
        </footer>
      </div>

      <svg
        width="100%"
        height="10"
        viewBox="0 0 360 10"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="block w-full"
      >
        <path d={BOTTOM_SAWTOOTH_PATH} fill="#F7F5EE" />
      </svg>
    </article>
  );
}
