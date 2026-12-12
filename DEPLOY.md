# Deploying the Hayat fix series

Nothing in this file has been run against production. It is the procedure for whoever holds push
access to `alkandri/hayat` and access to the Vercel project.

**Until step 2 is done, the live site still lets anyone into the demo account without a PIN.**
`POST /api/auth {"name":"user"}` returns 200 there today.

## 1. Apply the series

The series is one patch file on top of `516b447`. On 2026-12-12, `main` was at `516b447`.

```bash
git clone https://github.com/alkandri/hayat.git hayat && cd hayat
git checkout -b hayat-fixes 516b447
sha256sum /path/to/hayat-fixes-516b447-to-round9.patch   # must equal the sha256 in the delivery note
git am /path/to/hayat-fixes-516b447-to-round9.patch
git rev-list --count 516b447..HEAD                        # number of commits in the delivery note

npm ci
npx vitest run          # every file and test must pass
npx tsc --noEmit        # exit 0
npx eslint .            # exit 0
npx next build          # exit 0

git push origin hayat-fixes   # open a PR into main; review the Vercel preview before merging
```

If `main` has moved past `516b447`, apply the patch on `516b447` as above, then merge or rebase onto
`main`. Do not hand-edit the patch.

## 2. Environment variables (Vercel → Project → Settings → Environment Variables → Production)

Set these **before** the production deploy.

| Variable | Needed for | What breaks if it is missing |
|---|---|---|
| `SESSION_SECRET` (at least 16 characters; `AUTH_SECRET` is accepted) | Signing session cookies | The secret is derived from the Upstash token or, failing that, generated at random per instance, which logs everyone out on each cold start. Health shows `sessionSecret: "missing"` |
| `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL` + `KV_REST_API_TOKEN`) | Users, credentials, financial data, support tickets, recovery codes; rate limits and lockout shared across instances | Storage falls back to `/tmp` on Vercel, which is ephemeral: accounts and data vanish on recycle. Limits become per instance. Health shows `storage: "ephemeral"` |
| `RESEND_API_KEY` + `RECOVERY_EMAIL_FROM` (or `SUPPORT_EMAIL_FROM`), sender on a domain verified in Resend | E-mailed one-time codes for PIN recovery and legacy-account migration | Recovery answers 503 `recoveryUnavailable`. Health shows `pinRecovery: "no-sender"` (key without sender) or `"not-configured"` |
| `SUPPORT_WEBHOOK_URL`, or `RESEND_API_KEY` + `SUPPORT_EMAIL_TO` | Support tickets reaching a person | Tickets are only stored, and only if storage is persistent; otherwise submit returns 503. Health shows `supportDelivery: "not-configured"` |
| `ADMIN_ACTIVATION_KEY` | Creating staff accounts without an admin session | Staff self-registration is refused |
| `GEMINI_API_KEY` | AI Copilot | Copilot uses template answers |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Analytics, search-console verification | Both off |
| `NEXT_PUBLIC_TEST_ENV` | QA badge and test mode | **Must stay unset in production** |

## 3. Health check

```bash
curl -s https://hayatwebversion.vercel.app/api/health
```

Required: `"status": "ok"` and all four of these fields `"ok"`. `"degraded"` means do not continue.

| Field | `"ok"` means | Not `"ok"` |
|---|---|---|
| `sessionSecret` | `SESSION_SECRET` (or `AUTH_SECRET`) is set and at least 16 characters long | `missing`. Note this also shows when the secret is only derived from the Upstash token |
| `storage` | The Upstash pair is set (or the app is not running on Vercel). It is a **configuration** check: it does not contact Redis | `ephemeral`: on Vercel with no Upstash pair |
| `supportDelivery` | `SUPPORT_WEBHOOK_URL` is set, or `RESEND_API_KEY` + `SUPPORT_EMAIL_TO` | `not-configured` |
| `pinRecovery` | `RESEND_API_KEY` and a sender (`RECOVERY_EMAIL_FROM` or `SUPPORT_EMAIL_FROM`) are set. It cannot tell whether the sender's domain is verified; check 5 below does | `no-sender` or `not-configured` |

`status` itself only turns `"degraded"` on `sessionSecret` or `storage`, so read the four fields
individually. No secret value is ever included in the response.

## 4. Live-URL checks (in this order, after the health check)

```bash
BASE=https://hayatwebversion.vercel.app
```

1. **The demo signs in.** In a browser, click "Try Demo" on the landing page. The dashboard must greet
   "Hamad (Demo)". Equivalent request:
   `curl -s -X POST $BASE/api/auth -H 'Content-Type: application/json' -d '{"name":"user","pin":"1234"}'`
   → 200 with `"id":"demo-user"`. The demo PIN is public by design.
2. **The demo still signs in after a second cold start.** Redeploy (or wait for the instance to be
   recycled), then repeat check 1.
3. **The bypass is closed.**
   `curl -s -o /dev/null -w '%{http_code}\n' -X POST $BASE/api/auth -H 'Content-Type: application/json' -d '{"name":"user"}'`
   → **401**. This is the check that closes the live bypass.
4. **The deployed build is the reviewed one.**
   `curl -s -X POST $BASE/api/auth -H 'Content-Type: application/json' -d '{"name":"user","pin":1234}'`
   (the PIN as a number) → **401** with `"code":"pinRequired"`. Not 500, and not 200.
5. **One real recovery e-mail arrives.** Register a test account with an inbox you control, sign out,
   use "Forgot PIN", and confirm the 6-digit code arrives from the `RECOVERY_EMAIL_FROM` address. Use it
   once to set a new PIN, then sign in with that PIN.

After all five pass: the review's five spot checks, then scoring. Not before.

## 5. After deploy: credential audit (read-only)

`scripts/audit-credentials.mjs` lists the accounts whose stored credential is not PBKDF2. These are
legacy plaintext, unsalted SHA-256, or the PIN-less marker, and they are exactly the accounts whose
pre-deploy data is still server-only. The script prints counts per kind and one line per account
(kind, id, name). It **never prints a credential value**, and **it never writes**: on Upstash it only
calls GET, and on the file store it only reads.

```bash
# Against production (Upstash): run from a machine that has the production env vars
UPSTASH_REDIS_REST_URL=... UPSTASH_REDIS_REST_TOKEN=... node scripts/audit-credentials.mjs
node scripts/audit-credentials.mjs --json        # same report as JSON

# Without Upstash variables it reads the file store in HAYAT_DATA_DIR (default ./data)
HAYAT_DATA_DIR=/path/to/data node scripts/audit-credentials.mjs
```

Dry run (on a fixture file store with 5 accounts; not production):

```
source: file store <fixture> (read only)
accounts: 5  credential keys: 10  by kind: pbkdf2=2 pinless-marker=1 plaintext-legacy=1 sha256-legacy=1
accounts without a pbkdf2 credential: 3
  kind=pinless-marker  id=c3d2e1f0-0004-4c00-a000-000000000004  name="Never Set"
  kind=plaintext-legacy  id=3f6c1e2a-8b4d-4c1f-9a2e-7d5b6c4e1a90  name="Legacy Tester"
  kind=sha256-legacy  id=b2e1d3c4-0003-4b00-9000-000000000003  name="Old Sha"
credential keys with no matching account: 0
```

On that dry run, both fixture files had the same sha256 and the same mtime before and after two runs
(text and `--json`). The output contained none of the stored plaintext or SHA-256 values. Re-run the
audit periodically: the count should fall as legacy users sign in, and it should never rise.

## 6. Runbook

> Do not wipe, rotate or re-point the Upstash store until every legacy account has signed in once after deploy; until then, data those accounts entered before the deploy exists only in the server store.

Why: an account created before PINs were hashed has its credential upgraded to PBKDF2 at its first
successful sign-in after this deploy. Data it wrote before that was encrypted on the device with a key
that lasted one session, so the server copy is the only copy of that data.
