import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

// Upstash sliding window: 20 requests per 10 seconds per identifier. When Upstash is not configured,
// or a call to it fails, the same limit is applied in process memory; it never degrades to "allow".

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

// Bounded maps: drop expired keys first, then the least recently used, never everything at once
// (a wholesale clear() would let a flood of new identifiers reset every counter).
const MAP_CAP = 5000;
function pruneOldest(map, windowMs) {
  if (map.size <= MAP_CAP) return;
  const now = Date.now();
  for (const [key, times] of map) {
    if (!times.length || now - times[times.length - 1] >= windowMs) map.delete(key);
  }
  for (const key of map.keys()) {
    if (map.size <= MAP_CAP * 0.8) break;
    map.delete(key);
  }
}

function memoryLimit(identifier) {
  const now = Date.now();
  const hits = (memoryHits.get(identifier) || []).filter((t) => now - t < MEMORY_WINDOW_MS);
  hits.push(now);
  memoryHits.delete(identifier); // re-insert so active keys stay newest for pruning
  memoryHits.set(identifier, hits);
  pruneOldest(memoryHits, MEMORY_WINDOW_MS);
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
    const result = await ratelimit.limit(ip);
    memoryLimit(String(ip || 'anon')); // keep the local window warm in case the store fails next
    return result;
  } catch (error) {
    // Fail closed-ish: a storage error must never switch throttling off. Use the in-process window.
    console.warn('Rate limiting store failed, using the in-process limiter:', error?.message);
    return memoryLimit(String(ip || 'anon'));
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
  if (recent.length) accountFailures.set(key, recent);
  else accountFailures.delete(key);
  return recent;
}

/**
 * Seconds until this account's PIN sign-in unlocks again; 0 when it is not locked.
 * Memory: a sliding window, so the lock lifts when enough failures age out of it.
 * Store: INCR with an expiry set on the first failure, so the lock lifts when the key expires.
 */
export async function accountLockRemaining(account) {
  if (!account) return 0;
  const key = await accountKey(account);
  const redis = getCounterRedis();
  const recent = memoryFailures(key);
  let remainingMs = 0;
  if (recent.length >= ACCOUNT_FAIL_MAX) {
    // Locked until the failure that keeps the count at the limit leaves the window.
    remainingMs = recent[recent.length - ACCOUNT_FAIL_MAX] + ACCOUNT_FAIL_WINDOW_S * 1000 - Date.now();
  }
  if (redis) {
    try {
      if ((Number(await redis.get(key)) || 0) >= ACCOUNT_FAIL_MAX) {
        const ttl = Number(await redis.ttl(key));
        remainingMs = Math.max(remainingMs, (ttl > 0 ? ttl : ACCOUNT_FAIL_WINDOW_S) * 1000);
      }
    } catch (error) {
      console.warn('Account lockout store failed, checking process memory:', error?.message);
    }
  }
  return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
}

export async function isAccountLocked(account) {
  return (await accountLockRemaining(account)) > 0;
}

export async function recordAuthFailure(account) {
  if (!account) return;
  const key = await accountKey(account);
  const redis = getCounterRedis();
  // Always count in memory too, so a later store error still sees this instance's failures.
  const recent = memoryFailures(key);
  recent.push(Date.now());
  accountFailures.delete(key);
  accountFailures.set(key, recent);
  pruneOldest(accountFailures, ACCOUNT_FAIL_WINDOW_S * 1000);
  if (redis) {
    try {
      const count = await redis.incr(key);
      if (count === 1) await redis.expire(key, ACCOUNT_FAIL_WINDOW_S);
    } catch (error) {
      console.warn('Account lockout store failed, counting in process memory:', error?.message);
    }
  }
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
