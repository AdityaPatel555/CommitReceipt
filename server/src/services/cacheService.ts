export interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export interface TtlCacheOptions {
  ttlMs?: number;
  maxEntries?: number;
}

export interface CacheStats {
  entries: number;
  maxEntries: number;
  ttlMs: number;
}

export const DEFAULT_CACHE_TTL_MS = 21_600_000;
export const DEFAULT_CACHE_MAX_ENTRIES = 2_000;

export class TtlCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;

  constructor(options: TtlCacheOptions = {}) {
    this.ttlMs = options.ttlMs ?? DEFAULT_CACHE_TTL_MS;
    this.maxEntries = options.maxEntries ?? DEFAULT_CACHE_MAX_ENTRIES;
  }

  get(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) {
      return null;
    }

    if (Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    // Refresh recency for LRU eviction
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    }

    if (this.store.size >= this.maxEntries) {
      this.pruneExpired();
    }

    while (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey === undefined) {
        break;
      }
      this.store.delete(oldestKey);
    }

    this.store.set(key, {
      value,
      expiresAt: Date.now() + this.ttlMs,
    });
  }

  has(key: string): boolean {
    const entry = this.store.get(key);
    if (!entry) {
      return false;
    }
    if (Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      return false;
    }
    return true;
  }

  pruneExpired(): number {
    const now = Date.now();
    let removed = 0;
    for (const [key, entry] of this.store.entries()) {
      if (now >= entry.expiresAt) {
        this.store.delete(key);
        removed += 1;
      }
    }
    return removed;
  }

  size(): number {
    this.pruneExpired();
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getStats(): CacheStats {
    return {
      entries: this.size(),
      maxEntries: this.maxEntries,
      ttlMs: this.ttlMs,
    };
  }
}

export function getTimezoneBucketHours(tzOffsetMinutes: number): number {
  const bucket = Math.round(tzOffsetMinutes / 60);
  return Object.is(bucket, -0) ? 0 : bucket;
}

export function getCanonicalTimezoneOffsetMinutes(
  tzOffsetMinutes: number
): number {
  const canonical = getTimezoneBucketHours(tzOffsetMinutes) * 60;
  return Object.is(canonical, -0) ? 0 : canonical;
}

export function buildUserCacheKey(
  username: string,
  tzOffsetMinutes: number
): string {
  return `user:${username.toLowerCase()}:tz${getTimezoneBucketHours(tzOffsetMinutes)}`;
}

export function buildRepoCacheKey(
  owner: string,
  repo: string,
  tzOffsetMinutes: number
): string {
  return `repo:${owner.toLowerCase()}/${repo.toLowerCase()}:tz${getTimezoneBucketHours(tzOffsetMinutes)}`;
}
