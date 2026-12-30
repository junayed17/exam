interface CacheItem<T> {
  value: T;
  expiresAt: number;
  tags: string[];
}

/**
 * In-memory TTL Cache with Tag-based Invalidation
 * Dramatically accelerates read-heavy endpoints (e.g. subjects, topics, question bank)
 */
class MemoryCacheService {
  private cache = new Map<string, CacheItem<any>>();

  /**
   * Get an item from cache, or return null if expired or missing
   */
  get<T>(key: string): T | null {
    const item = this.cache.get(key);
    if (!item) return null;

    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return item.value as T;
  }

  /**
   * Set an item with TTL in seconds and optional tags
   */
  set<T>(key: string, value: T, ttlSeconds: number = 60, tags: string[] = []): void {
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
      tags,
    });
  }

  /**
   * Invalidate a single key
   */
  del(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Invalidate all keys matching any of the specified tags
   */
  invalidateTags(tags: string[]): void {
    const tagSet = new Set(tags);
    for (const [key, item] of this.cache.entries()) {
      if (item.tags.some((t) => tagSet.has(t))) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Clear the entire cache
   */
  clear(): void {
    this.cache.clear();
  }
}

export const serverCache = new MemoryCacheService();
