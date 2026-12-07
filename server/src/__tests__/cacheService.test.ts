import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildRepoCacheKey,
  buildUserCacheKey,
  getTimezoneBucketHours,
  TtlCache,
} from "../services/cacheService.js";

describe("cacheService", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns cached entries before TTL and expires them after 6 hours", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T00:00:00.000Z"));

    const cache = new TtlCache<string>({
      ttlMs: 21_600_000,
      maxEntries: 100,
    });

    cache.set("user:torvalds:tz0", "receipt-payload");
    expect(cache.get("user:torvalds:tz0")).toBe("receipt-payload");
    expect(cache.has("user:torvalds:tz0")).toBe(true);

    vi.advanceTimersByTime(21_599_000);
    expect(cache.get("user:torvalds:tz0")).toBe("receipt-payload");

    vi.advanceTimersByTime(2_000);
    expect(cache.get("user:torvalds:tz0")).toBeNull();
    expect(cache.has("user:torvalds:tz0")).toBe(false);
    expect(cache.size()).toBe(0);
  });

  it("evicts least recently used entries when maxEntries is exceeded", () => {
    const cache = new TtlCache<number>({ ttlMs: 60_000, maxEntries: 2 });

    cache.set("k1", 1);
    cache.set("k2", 2);
    // Access k1 so k2 becomes least recently used
    expect(cache.get("k1")).toBe(1);

    cache.set("k3", 3);
    expect(cache.get("k2")).toBeNull();
    expect(cache.get("k1")).toBe(1);
    expect(cache.get("k3")).toBe(3);
  });

  it("normalizes cache keys lowercase and buckets timezone offset to whole hours", () => {
    expect(getTimezoneBucketHours(-330)).toBe(-5);
    expect(getTimezoneBucketHours(-331)).toBe(-6);
    expect(getTimezoneBucketHours(-0)).toBe(0);
    expect(buildUserCacheKey("TorValds", 0)).toBe("user:torvalds:tz0");
    expect(buildRepoCacheKey("Facebook", "React", 300)).toBe(
      "repo:facebook/react:tz5"
    );
  });
});
