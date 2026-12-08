import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

// Create a new ratelimiter, that allows 20 requests per 10 seconds
// We degrade gracefully if the redis credentials are not configured
// to ensure the business logic does not break and UX is preserved.

let ratelimit = null;

try {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    const redis = Redis.fromEnv();
    ratelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(20, '10 s'),
      analytics: true,
      prefix: '@upstash/ratelimit',
    });
  }
} catch (error) {
  console.warn('Failed to initialize Upstash Redis for rate limiting:', error);
}

/**
 * Checks if the request should be rate limited.
 * @param {string} ip - The identifier for the rate limit (e.g. IP address).
 * @returns {Promise<{ success: boolean, limit: number, remaining: number, reset: number }>}
 */
// In-process fallback so login/PIN guessing is still throttled when Upstash is not configured
// (local dev, preview deploys). It is per-instance and therefore weaker than the Redis limiter,
// but an unlimited brute-force window is worse.
const MEMORY_WINDOW_MS = 10_000;
const MEMORY_MAX = 20;
const memoryHits = new Map();

function memoryLimit(identifier) {
  const now = Date.now();
  const hits = (memoryHits.get(identifier) || []).filter((t) => now - t < MEMORY_WINDOW_MS);
  hits.push(now);
  memoryHits.set(identifier, hits);
  if (memoryHits.size > 5000) memoryHits.clear();
  const success = hits.length <= MEMORY_MAX;
  return {
    success,
    limit: MEMORY_MAX,
    remaining: Math.max(0, MEMORY_MAX - hits.length),
    reset: hits.length ? hits[0] + MEMORY_WINDOW_MS : now,
  };
}

export async function checkRateLimit(ip) {
  if (!ratelimit) {
    // Graceful degradation when Redis is not configured, but never unthrottled.
    return memoryLimit(String(ip || 'anon'));
  }
  
  try {
    return await ratelimit.limit(ip);
  } catch (error) {
    console.warn('Rate limiting check failed, allowing request to proceed:', error);
    return { success: true, limit: 20, remaining: 20, reset: 0 };
  }
}
