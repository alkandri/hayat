import { describe, it, expect, vi } from 'vitest';

// Round 5: an Upstash error used to return { success: true }, silently switching off the limiter
// (and with it the brute-force protection behind PIN recovery). It must fall back to memory instead.
vi.hoisted(() => {
  process.env.UPSTASH_REDIS_REST_URL = 'https://store.invalid';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token';
});

const down = () => Promise.reject(new Error('store unavailable'));
vi.mock('@upstash/redis', () => ({
  Redis: { fromEnv: () => ({ get: down, incr: down, expire: down, del: down }) },
}));
vi.mock('@upstash/ratelimit', () => {
  class Ratelimit {
    static slidingWindow() {
      return {};
    }
    limit() {
      return down();
    }
  }
  return { Ratelimit };
});

const { checkRateLimit, isAccountLocked, recordAuthFailure, clearAuthFailures } = await import('../ratelimit.js');

describe('rate limiting when the Upstash store errors', () => {
  it('falls back to the in-process window instead of allowing everything', async () => {
    const results = [];
    for (let i = 0; i < 25; i++) results.push((await checkRateLimit('auth:login:198.51.100.7')).success);
    expect(results.slice(0, 20).every(Boolean)).toBe(true);
    expect(results.slice(20).some((ok) => ok)).toBe(false);
  });

  it('other identifiers keep their own window', async () => {
    expect((await checkRateLimit('auth:login:198.51.100.8')).success).toBe(true);
  });

  it('the per-account lockout still locks after 10 failures', async () => {
    for (let i = 0; i < 9; i++) await recordAuthFailure('store-down-account');
    expect(await isAccountLocked('store-down-account')).toBe(false);
    await recordAuthFailure('store-down-account');
    expect(await isAccountLocked('store-down-account')).toBe(true);
    await clearAuthFailures('store-down-account');
    expect(await isAccountLocked('store-down-account')).toBe(false);
  });
});
