import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

// Create a new ratelimiter, that allows 5 requests per 60 seconds
const limiter = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(5, '60 s'),
  analytics: true,
  prefix: '@upstash/ratelimit',
});

export async function proxy(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith('/api/auth')) {
    // Only attempt rate limiting if UPSTASH_REDIS_REST_URL is configured
    if (!process.env.UPSTASH_REDIS_REST_URL) {
      console.warn('Upstash Redis is not configured. Rate limiting is disabled.');
      return NextResponse.next();
    }
    
    const ip = req.headers.get('x-forwarded-for') ?? 'anon';
    const { success, pending, limit, reset, remaining } = await limiter.limit(ip);
    
    if (!success) {
      return new NextResponse('Too many attempts. Please try again later.', {
        status: 429,
        headers: {
          'X-RateLimit-Limit': limit.toString(),
          'X-RateLimit-Remaining': remaining.toString(),
          'X-RateLimit-Reset': reset.toString(),
        },
      });
    }

    const res = NextResponse.next();
    res.headers.set('X-RateLimit-Limit', limit.toString());
    res.headers.set('X-RateLimit-Remaining', remaining.toString());
    res.headers.set('X-RateLimit-Reset', reset.toString());
    
    return res;
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: ['/api/auth/:path*'],
};
