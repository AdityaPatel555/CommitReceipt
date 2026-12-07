export interface BarcodeSegment {
  x: number;
  width: number;
  height: number;
}

export interface EncodedBarcode {
  bars: BarcodeSegment[];
  totalWidth: number;
}

export function hashBarcodeSeed(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function encodeBarcodeBars(seedInput: string): EncodedBarcode {
  let state = hashBarcodeSeed(seedInput) || 123456789;
  const nextRand = (): number => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return state >>> 0;
  };

  const bars: BarcodeSegment[] = [];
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
