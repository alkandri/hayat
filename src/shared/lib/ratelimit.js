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
export async function checkRateLimit(ip) {
  if (!ratelimit) {
    // Graceful fallback if Redis is not configured
    return { success: true, limit: 20, remaining: 20, reset: 0 };
  }
  
  try {
    return await ratelimit.limit(ip);
  } catch (error) {
    console.warn('Rate limiting check failed, allowing request to proceed:', error);
    return { success: true, limit: 20, remaining: 20, reset: 0 };
  }
}
