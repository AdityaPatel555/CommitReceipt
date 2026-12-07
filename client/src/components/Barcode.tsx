import { useMemo } from "react";

interface BarcodeProps {
  seed: string;
  code: string;
}

interface BarSegment {
  x: number;
  width: number;
  height: number;
}

function hashSeed(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function buildBarcodeBars(seedInput: string): {
  bars: BarSegment[];
  totalWidth: number;
} {
  let state = hashSeed(seedInput) || 123456789;
  const nextRand = (): number => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return state >>> 0;
  };

  const bars: BarSegment[] = [];
  let cursorX = 0;

  // Left guard bars
  bars.push({ x: cursorX, width: 2, height: 42 });
  cursorX += 4;
  bars.push({ x: cursorX, width: 1, height: 42 });
  cursorX += 4;

  const dataBarCount = 44;
  const middleIndex = Math.floor(dataBarCount / 2);

  for (let i = 0; i < dataBarCount; i += 1) {
    if (i === middleIndex) {
      bars.push({ x: cursorX, width: 1, height: 42 });
      cursorX += 3;
      bars.push({ x: cursorX, width: 1, height: 42 });
      cursorX += 4;
    }

    const r = nextRand();
    const width = (r % 3) + 1;
    const gap = ((r >>> 4) % 2) + 1;

    bars.push({ x: cursorX, width, height: 34 });
    cursorX += width + gap;
  }

  // Right guard bars
  bars.push({ x: cursorX, width: 1, height: 42 });
  cursorX += 3;
  bars.push({ x: cursorX, width: 2, height: 42 });
  cursorX += 2;

  return { bars, totalWidth: cursorX };
}

export function Barcode({ seed, code }: BarcodeProps) {
  const { bars, totalWidth } = useMemo(
    () => buildBarcodeBars(`${seed}:${code}`),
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
