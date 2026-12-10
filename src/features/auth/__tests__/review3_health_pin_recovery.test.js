import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import os from 'os';
import path from 'path';

// Round 5: /api/health reported only supportDelivery (RESEND_API_KEY + SUPPORT_EMAIL_TO), while PIN
// recovery needs RESEND_API_KEY + a sender on a verified domain. It now has its own check.
const VARS = ['RESEND_API_KEY', 'RECOVERY_EMAIL_FROM', 'SUPPORT_EMAIL_FROM', 'SUPPORT_EMAIL_TO', 'SUPPORT_WEBHOOK_URL'];
let GET, setRecoveryMailer;

const checks = async () => (await (await GET()).json()).checks;

beforeAll(async () => {
  process.env.HAYAT_DATA_DIR = path.join(os.tmpdir(), `hayat-health-${Date.now()}`);
  ({ GET } = await import('../../../../app/api/health/route.js'));
  ({ setRecoveryMailer } = await import('../../../../app/api/_lib/recovery.js'));
  setRecoveryMailer(null);
});

beforeEach(() => {
  for (const v of VARS) delete process.env[v];
});

describe('/api/health pinRecovery', () => {
  it('not-configured without a Resend key', async () => {
    expect((await checks()).pinRecovery).toBe('not-configured');
  });

  it('no-sender with a key but only the Resend test sender (delivers to the account owner only)', async () => {
    process.env.RESEND_API_KEY = 're_test_value';
    process.env.SUPPORT_EMAIL_TO = 'support@example.com';
    const c = await checks();
    expect(c.supportDelivery).toBe('ok');
    expect(c.pinRecovery).toBe('no-sender');
  });

  it('ok with the key and a recovery sender, even when support delivery is not set up', async () => {
    process.env.RESEND_API_KEY = 're_test_value';
    process.env.RECOVERY_EMAIL_FROM = 'Hayat <no-reply@example.com>';
    const c = await checks();
    expect(c.pinRecovery).toBe('ok');
    expect(c.supportDelivery).toBe('not-configured');
  });

  it('never echoes a secret value', async () => {
    process.env.RESEND_API_KEY = 're_test_value';
    process.env.RECOVERY_EMAIL_FROM = 'Hayat <no-reply@example.com>';
    const text = await (await GET()).text();
    expect(text).not.toContain('re_test_value');
    expect(text).not.toContain('no-reply@example.com');
  });
});
