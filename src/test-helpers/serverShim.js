// Test helper: routes the client's fetch('/api/...') to the real Next.js route handlers in-process,
// with a cookie jar, so client code and server code are exercised together without a network.
import { NextRequest } from 'next/server';

export async function makeServerShim(dataDir) {
  process.env.HAYAT_DATA_DIR = dataDir;
  for (const k of ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'KV_REST_API_URL', 'KV_REST_API_TOKEN', 'RESEND_API_KEY']) delete process.env[k];
  const auth = await import('../../app/api/auth/route.js');
  const data = await import('../../app/api/user/data/route.js');
  const jar = new Map();
  let ipSeq = 1;
  const calls = [];
  const fetchShim = async (url, opts = {}) => {
    const u = new URL(String(url), 'http://localhost');
    const method = String(opts.method || 'GET').toUpperCase();
    const mod = u.pathname === '/api/auth' ? auth : u.pathname === '/api/user/data' ? data : null;
    calls.push({ method, path: u.pathname, body: opts.body ? String(opts.body) : '' });
    if (!mod || !mod[method]) return new Response('{}', { status: 404 });
    const headers = new Headers(opts.headers || {});
    headers.set('x-forwarded-for', opts.ip || `10.77.${Math.floor(ipSeq / 200)}.${(ipSeq++ % 200) + 1}`);
    // A browser also sends the page's own cookies (e.g. finance_app_lang, written by LanguageContext).
    const pageCookies = typeof document !== 'undefined' && document.cookie ? [document.cookie] : [];
    const cookie = [...pageCookies, ...[...jar].map(([k, v]) => `${k}=${v}`)].join('; ');
    if (cookie) headers.set('cookie', cookie);
    const res = await mod[method](new NextRequest(u.href, { method, headers, body: method === 'GET' || method === 'HEAD' ? undefined : opts.body }));
    for (const c of res.headers.getSetCookie()) {
      const [kv] = c.split(';');
      const i = kv.indexOf('=');
      const k = kv.slice(0, i), v = kv.slice(i + 1);
      if (!v || /Max-Age=0|Expires=Thu, 01 Jan 1970/i.test(c)) jar.delete(k); else jar.set(k, v);
    }
    return res;
  };
  return { fetchShim, jar, calls };
}
