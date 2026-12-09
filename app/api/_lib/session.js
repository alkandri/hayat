import crypto from 'crypto';

export const SESSION_COOKIE = 'finance_session';
export const SESSION_ID_COOKIE = 'finance_session_id';
export const SESSION_SIG_COOKIE = 'finance_session_sig';
// The signed value expires after 12 hours (checked server-side in readSession). The cookie itself is
// a browser-session cookie (no Max-Age/Expires), so closing the browser also ends the sign-in.
// A 7-day persistent cookie made every shared/kiosk device a standing risk.
const SESSION_MAX_AGE = 60 * 60 * 12;

let ephemeralSecret = null;
let warnedAboutEphemeral = false;

function getSessionSecret() {
  const explicit = process.env.SESSION_SECRET || process.env.AUTH_SECRET;
  if (explicit && explicit.length >= 16) return explicit;
  if (explicit && explicit.length < 16) {
    console.warn('[session] SESSION_SECRET is shorter than 16 characters and is being ignored.');
  }
  const storeToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (storeToken) {
    return crypto.createHmac('sha256', storeToken).update('hayat-session-v1').digest('hex');
  }
  if (process.env.NODE_ENV !== 'production') return 'hayat-dev-session-secret-not-for-production';
  // A randomly generated secret changes on every server instance, which silently logs every user
  // out on each cold start (and breaks multi-instance deploys). Make the cause visible in logs.
  if (!warnedAboutEphemeral) {
    warnedAboutEphemeral = true;
    console.error(
      '[session] SESSION_SECRET is not set. Falling back to a per-instance random secret: ' +
        'sessions will be invalidated on every restart. Set SESSION_SECRET in the deployment env.'
    );
  }
  if (!ephemeralSecret) ephemeralSecret = crypto.randomBytes(32).toString('hex');
  return ephemeralSecret;
}

function sign(name, id, exp) {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${name}\n${id || ''}\n${exp}`)
    .digest('base64url');
}

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function readCookie(request, name) {
  const cookie = request?.cookies?.get ? request.cookies.get(name) : null;
  return cookie?.value || '';
}

export function readSession(request) {
  const rawName = readCookie(request, SESSION_COOKIE);
  const rawSig = readCookie(request, SESSION_SIG_COOKIE);
  if (!rawName || !rawSig) return null;
  const name = safeDecode(rawName);
  const id = safeDecode(readCookie(request, SESSION_ID_COOKIE));
  const [exp, sig] = safeDecode(rawSig).split('.');
  const expNum = Number(exp);
  if (!sig || !Number.isFinite(expNum) || expNum < Date.now()) return null;
  const expected = sign(name, id, expNum);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return { name, id: id || null };
}

function cookieOptions(request) {
  const isHttps =
    request?.headers?.get?.('x-forwarded-proto') === 'https' || String(request?.url || '').startsWith('https://');
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' && isHttps,
    sameSite: 'strict',
    path: '/',
  };
}

export function setSessionCookies(response, request, { name, id }) {
  const exp = Date.now() + SESSION_MAX_AGE * 1000;
  const opts = cookieOptions(request);
  response.cookies.set({ name: SESSION_COOKIE, value: encodeURIComponent(name), ...opts });
  response.cookies.set({ name: SESSION_ID_COOKIE, value: encodeURIComponent(id || ''), ...opts });
  response.cookies.set({ name: SESSION_SIG_COOKIE, value: `${exp}.${sign(name, id || '', exp)}`, ...opts });
  return response;
}

export function clearSessionCookies(response) {
  response.cookies.delete(SESSION_COOKIE);
  response.cookies.delete(SESSION_ID_COOKIE);
  response.cookies.delete(SESSION_SIG_COOKIE);
  return response;
}

export function buildSessionCookieHeader({ name, id }) {
  const exp = Date.now() + SESSION_MAX_AGE * 1000;
  return [
    `${SESSION_COOKIE}=${encodeURIComponent(name)}`,
    `${SESSION_ID_COOKIE}=${encodeURIComponent(id || '')}`,
    `${SESSION_SIG_COOKIE}=${exp}.${sign(name, id || '', exp)}`,
  ].join('; ');
}
