import { NextResponse } from 'next/server';
import { isPersistent, checkStorage } from '../../../backend/db';
import { recoveryDeliveryConfigured } from '../_lib/recovery';

// A health endpoint that only says "ok" hides the two failure modes that actually bite in
// production: a missing session secret (everyone gets logged out on restart) and missing
// storage (accounts reset). Report them, without leaking any secret value.
export const dynamic = 'force-dynamic';

const has = (name) => Boolean(process.env[name] && String(process.env[name]).trim());

export async function GET() {
  const sessionSecret =
    (has('SESSION_SECRET') && String(process.env.SESSION_SECRET).length >= 16) ||
    (has('AUTH_SECRET') && String(process.env.AUTH_SECRET).length >= 16);
  // Configured is not the same as working: 'ok' only after a real, time-bounded read of the
  // credentials key. Without a persistent store on Vercel the data is ephemeral.
  const storage = isPersistent() ? await checkStorage() : 'ephemeral';
  const support = has('SUPPORT_WEBHOOK_URL') || (has('RESEND_API_KEY') && has('SUPPORT_EMAIL_TO'));
  // PIN recovery and legacy migration e-mail a one-time code: they need the Resend key AND a sender
  // on a verified domain (RECOVERY_EMAIL_FROM, or SUPPORT_EMAIL_FROM). The env can show the sender is
  // set, not that its domain is verified in Resend; confirm that once with a real recovery e-mail.
  const pinRecovery = recoveryDeliveryConfigured()
    ? 'ok'
    : has('RESEND_API_KEY')
      ? 'no-sender'
      : 'not-configured';

  const checks = {
    sessionSecret: sessionSecret ? 'ok' : 'missing',
    sessionSecretSource: has('SESSION_SECRET') || has('AUTH_SECRET') ? 'env' : 'derived-or-ephemeral',
    storage,
    supportDelivery: support ? 'ok' : 'not-configured',
    pinRecovery,
    adminActivation: has('ADMIN_ACTIVATION_KEY') ? 'ok' : 'missing',
    aiCopilot: has('GEMINI_API_KEY') ? 'ok' : 'not-configured',
  };

  // `degraded` = the app runs, but not in a way you should announce publicly.
  const degraded = checks.sessionSecret !== 'ok' || checks.storage !== 'ok';
  const status = degraded ? 'degraded' : 'ok';

  return NextResponse.json(
    {
      status,
      timestamp: new Date().toISOString(),
      env: process.env.NODE_ENV,
      checks,
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
