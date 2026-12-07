import { useMemo } from "react";
import { encodeBarcodeBars } from "../lib/barcode";

interface BarcodeProps {
  seed: string;
  code: string;
}

export function Barcode({ seed, code }: BarcodeProps) {
  const { bars, totalWidth } = useMemo(
    () => encodeBarcodeBars(`${seed}:${code}`),
    [seed, code]
  );

  return (
    <div className="mt-3 flex flex-col items-center">
      <svg
        width="100%"
        height="44"
        viewBox={`0 0 ${totalWidth} 44`}
        preserveAspectRatio="none"
        aria-hidden="true"
        className="max-w-[268px] text-[#1A1A1A]"
      >
        {bars.map((bar, index) => (
          <rect
            key={`${bar.x}-${index}`}
            x={bar.x}
            y={1}
            width={bar.width}
            height={bar.height}
            fill="currentColor"
          />
        ))}
      </svg>
      <p className="mt-1.5 font-mono text-[10px] tracking-[0.2em] text-zinc-800">
        {code}
      </p>
    </div>
  );
}
