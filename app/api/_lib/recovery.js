import crypto from 'crypto';
import { getRecoveryCodes, saveRecoveryCodes } from '../../../backend/db';

// A PIN can only be reset by someone who can read the account's inbox. Knowing the address is not
// proof of ownership: e-mail addresses are routinely public, guessable or leaked.
const CODE_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const norm = (v) => String(v || '').trim().normalize('NFC').toLowerCase();

export function recoverySubject(record) {
  return norm(record?.id || record?.name);
}

const digest = (subject, code) => crypto.createHash('sha256').update(`${subject}:${code}`).digest('hex');

async function resendMailer({ to, code, name, lang }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !to) return false;
  const isEn = lang === 'en';
  const subject = isEn ? 'Your Hayat PIN reset code' : 'رمز إعادة تعيين الرمز السري في حياة';
  const text = isEn
    ? `Hello ${name},\n\nYour PIN reset code is ${code}. It expires in 10 minutes.\nIf you did not ask for this, ignore this e-mail: your PIN has not changed.`
    : `مرحباً ${name}،\n\nرمز إعادة تعيين الرمز السري هو ${code}، وينتهي خلال 10 دقائق.\nإذا لم تطلب ذلك فتجاهل هذه الرسالة؛ لم يتغير رمزك السري.`;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: recoverySender(),
        to: [to],
        subject,
        text,
      }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

let mailer = resendMailer;

/** Test seam: route the code somewhere observable instead of sending an e-mail. */
export function setRecoveryMailer(fn) {
  mailer = typeof fn === 'function' ? fn : resendMailer;
}

/**
 * The sender for recovery codes. Resend's shared test sender (onboarding@resend.dev) only delivers
 * to the Resend account owner, so it is not a working recovery channel: without a sender on the
 * project's own verified domain, recovery reports itself unavailable instead of "sending" codes
 * that never arrive.
 */
export function recoverySender() {
  const from = String(process.env.RECOVERY_EMAIL_FROM || process.env.SUPPORT_EMAIL_FROM || '').trim();
  return from;
}

export function recoveryDeliveryConfigured() {
  if (mailer !== resendMailer) return true;
  return Boolean(String(process.env.RESEND_API_KEY || '').trim() && recoverySender());
}

/** Creates a fresh 6-digit code for the account and e-mails it to the registered address. */
export async function issueRecoveryCode(record, lang) {
  const subject = recoverySubject(record);
  if (!subject || !record?.email) return false;
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  const codes = await getRecoveryCodes();
  const now = Date.now();
  for (const [key, entry] of Object.entries(codes)) {
    if (!entry || entry.exp < now) delete codes[key];
  }
  codes[subject] = { h: digest(subject, code), exp: now + CODE_TTL_MS, attempts: 0 };
  await saveRecoveryCodes(codes);
  const sent = await mailer({ to: String(record.email).trim(), code, name: record.name, lang });
  if (!sent) console.error('[recovery] PIN reset e-mail could not be delivered for one account.');
  return sent;
}

/** One-time check: a correct code is consumed; wrong codes count towards a small attempt budget. */
export async function consumeRecoveryCode(record, code) {
  const subject = recoverySubject(record);
  const clean = String(code || '').trim();
  if (!subject || !/^[0-9]{6}$/.test(clean)) return false;
  const codes = await getRecoveryCodes();
  const entry = codes[subject];
  if (!entry || entry.exp < Date.now() || entry.attempts >= MAX_ATTEMPTS) return false;
  const a = Buffer.from(digest(subject, clean));
  const b = Buffer.from(String(entry.h));
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (ok) {
    delete codes[subject];
  } else {
    codes[subject] = { ...entry, attempts: entry.attempts + 1 };
  }
  await saveRecoveryCodes(codes);
  return ok;
}
