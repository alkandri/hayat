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

// ---------------------------------------------------------------------------------------------
// Per-account lockout. The IP limiter above stops one machine hammering the endpoint, but a 4-digit
// PIN is only 10,000 guesses: an attacker who spreads guesses across addresses never meets it.
// Counting failures per *account* closes that gap. Ten wrong PINs inside 15 minutes lock that
// account's PIN sign-in for the rest of the window, whichever addresses the guesses came from.
// ---------------------------------------------------------------------------------------------
const ACCOUNT_FAIL_MAX = 10;
const ACCOUNT_FAIL_WINDOW_S = 15 * 60;
const accountFailures = new Map();
let counterRedis;

function getCounterRedis() {
  if (counterRedis !== undefined) return counterRedis;
  counterRedis = null;
  try {
    if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
      counterRedis = Redis.fromEnv();
    }
  } catch (error) {
    console.warn('Account lockout counter is using in-process memory:', error?.message);
  }
  return counterRedis;
}

async function accountKey(account) {
  const text = String(account || '').trim().normalize('NFC').toLowerCase();
  const bytes = new TextEncoder().encode(`hayat-authfail:${text}`);
  const hash = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return `hayat:authfail:${Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}

function memoryFailures(key) {
  const now = Date.now();
  const recent = (accountFailures.get(key) || []).filter((t) => now - t < ACCOUNT_FAIL_WINDOW_S * 1000);
  accountFailures.set(key, recent);
  return recent;
}

export async function isAccountLocked(account) {
  if (!account) return false;
  const key = await accountKey(account);
  const redis = getCounterRedis();
  if (redis) {
    try {
      return Number(await redis.get(key)) >= ACCOUNT_FAIL_MAX;
    } catch (error) {
      console.warn('Account lockout check failed:', error?.message);
    }
  }
  return memoryFailures(key).length >= ACCOUNT_FAIL_MAX;
}

export async function recordAuthFailure(account) {
  if (!account) return;
  const key = await accountKey(account);
  const redis = getCounterRedis();
  if (redis) {
    try {
      const count = await redis.incr(key);
      if (count === 1) await redis.expire(key, ACCOUNT_FAIL_WINDOW_S);
      return;
    } catch (error) {
      console.warn('Account lockout counter failed:', error?.message);
    }
  }
  const recent = memoryFailures(key);
  recent.push(Date.now());
  accountFailures.set(key, recent);
  if (accountFailures.size > 5000) accountFailures.clear();
}

export async function clearAuthFailures(account) {
  if (!account) return;
  const key = await accountKey(account);
  const redis = getCounterRedis();
  if (redis) {
    try {
      await redis.del(key);
    } catch (error) {
      console.warn('Account lockout reset failed:', error?.message);
    }
  }
  accountFailures.delete(key);
}
