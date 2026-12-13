// How long to wait after "too many attempts": the server words it in its message, and the sign-in and
// unlock screens count it down from the Retry-After the server sends.

function arabicCount(n, one, two, few, many) {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}

/** "15 minutes" / "15 دقيقة", "40 seconds" / "40 ثانية". Rounded up, so the wait is never understated. */
export function waitPhrase(seconds, lang) {
  const s = Math.max(1, Math.ceil(Number(seconds) || 0));
  if (s < 60) {
    if (lang === 'en') return `${s} ${s === 1 ? 'second' : 'seconds'}`;
    return arabicCount(s, 'ثانية واحدة', 'ثانيتين', 'ثوانٍ', 'ثانية');
  }
  const m = Math.ceil(s / 60);
  if (lang === 'en') return `${m} ${m === 1 ? 'minute' : 'minutes'}`;
  return arabicCount(m, 'دقيقة واحدة', 'دقيقتين', 'دقائق', 'دقيقة');
}

export function tooManyAttemptsMessage(seconds, lang) {
  return lang === 'en'
    ? `Too many attempts. Try again in ${waitPhrase(seconds, 'en')}.`
    : `محاولات كثيرة. حاول مرة أخرى بعد ${waitPhrase(seconds, 'ar')}.`;
}

/** "2:05" */
export function clockText(seconds) {
  const s = Math.max(0, Math.ceil(Number(seconds) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Seconds to wait from a 429: the Retry-After header, else the body's retryAfter; null when absent. */
export function readRetryAfter(res, body) {
  const header = Number(res?.headers?.get?.('retry-after'));
  if (Number.isFinite(header) && header > 0) return Math.ceil(header);
  const fromBody = Number(body?.retryAfter);
  return Number.isFinite(fromBody) && fromBody > 0 ? Math.ceil(fromBody) : null;
}
