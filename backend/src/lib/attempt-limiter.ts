/**
 * Small in-memory limit on repeated attempts, keyed by (for example) admin id.
 *
 * Counts live in this process only: restarting the API clears them, and they are
 * not shared between several API instances.
 */
export function createAttemptLimiter(maxAttempts: number, windowMs: number) {
  const entries = new Map<string, { count: number; resetAt: number }>();

  return {
    /** Record an attempt. Returns false when the limit has already been reached. */
    take(key: string): boolean {
      const now = Date.now();
      const entry = entries.get(key);
      if (!entry || entry.resetAt <= now) {
        entries.set(key, { count: 1, resetAt: now + windowMs });
        return true;
      }
      if (entry.count >= maxAttempts) return false;
      entry.count += 1;
      return true;
    },
    reset(key: string): void {
      entries.delete(key);
    },
  };
}
