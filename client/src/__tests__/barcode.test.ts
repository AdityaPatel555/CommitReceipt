import { describe, expect, it } from "vitest";
import { encodeBarcodeBars, hashBarcodeSeed } from "../lib/barcode";

describe("barcode encoder", () => {
  it("hashes and encodes seeds deterministically", () => {
    expect(hashBarcodeSeed("torvalds")).toBe(hashBarcodeSeed("torvalds"));
    expect(hashBarcodeSeed("torvalds")).not.toBe(hashBarcodeSeed("gaearon"));

    const first = encodeBarcodeBars("torvalds:04 2026 8491 0000 0000");
    const second = encodeBarcodeBars("torvalds:04 2026 8491 0000 0000");
    expect(first).toEqual(second);

    const other = encodeBarcodeBars("gaearon:04 2026 1111 0000 0000");
    expect(first.bars).not.toEqual(other.bars);
  });

  it("produces guard bars, bounded data bar widths, and positive totalWidth", () => {
    const encoded = encodeBarcodeBars("");
    expect(encoded.totalWidth).toBeGreaterThan(100);
    // 2 left guard + 2 center guard + 44 data + 2 right guard = 50 bars
    expect(encoded.bars).toHaveLength(50);

    for (const bar of encoded.bars) {
      expect(bar.width).toBeGreaterThanOrEqual(1);
      expect(bar.width).toBeLessThanOrEqual(3);
      expect(bar.height === 34 || bar.height === 42).toBe(true);
      expect(bar.x).toBeGreaterThanOrEqual(0);
    }
  });
});
