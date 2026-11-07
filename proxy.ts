import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

let limiter: Ratelimit | null = null;

try {
  if (
    process.env.UPSTASH_REDIS_REST_URL &&
    process.env.UPSTASH_REDIS_REST_TOKEN
  ) {
    limiter = new Ratelimit({
      redis: Redis.fromEnv(),
      limiter: Ratelimit.slidingWindow(20, "60 s"),
      analytics: true,
      prefix: "@upstash/ratelimit",
    });
  }
} catch (err) {
  console.warn("Upstash Redis initialization skipped in proxy:", err);
}

export async function proxy(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith("/api/auth") && req.method !== "GET") {
    if (!limiter) {
      return NextResponse.next();
    }

    try {
      const ip = req.headers.get("x-forwarded-for") ?? "anon";
      const { success, limit, reset, remaining } = await limiter.limit(ip);

      if (!success) {
        return new NextResponse("Too many attempts. Please try again later.", {
          status: 429,
          headers: {
            "X-RateLimit-Limit": limit.toString(),
            "X-RateLimit-Remaining": remaining.toString(),
            "X-RateLimit-Reset": reset.toString(),
          },
        });
      }

      const res = NextResponse.next();
      res.headers.set("X-RateLimit-Limit", limit.toString());
      res.headers.set("X-RateLimit-Remaining", remaining.toString());
      res.headers.set("X-RateLimit-Reset", reset.toString());

      return res;
    } catch (err) {
      console.warn("Rate limit check failed in proxy, proceeding:", err);
      return NextResponse.next();
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/auth/:path*"],
};
