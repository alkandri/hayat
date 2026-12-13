export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getCredentials, saveCredentials, getUsers, saveUsers } from '../../../backend/db';
import { hashPin, verifyPinHash } from './authUtils';
import { readSession, setSessionCookies, clearSessionCookies } from '../_lib/session';
import { checkRateLimit, accountLockRemaining, recordAuthFailure, clearAuthFailures } from '../../../src/shared/lib/ratelimit';
import { pinWeakness, pinWeaknessMessage } from '../../../src/shared/lib/pinPolicy';
import { tooManyAttemptsMessage } from '../../../src/shared/lib/retryWait';
import { issueRecoveryCode, consumeRecoveryCode, recoveryDeliveryConfigured, recoverySubject } from '../_lib/recovery';

const PRIVATE_HEADERS = {
  'Cache-Control': 'private, no-store, no-cache, must-revalidate',
};

const PIN_RE = /^[0-9]{4,6}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEMO_NAMES = ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'user'];

const MESSAGES = {
  nameRequired: { en: 'Name is required', ar: 'الاسم مطلوب لتسجيل الدخول' },
  pinRequired: { en: 'A 4 to 6 digit PIN is required', ar: 'الرمز السري مطلوب ويجب أن يتكون من 4 إلى 6 أرقام' },
  invalidCredentials: { en: 'Invalid username or PIN', ar: 'اسم المستخدم أو الرمز السري غير صحيح' },
  legacyPin: {
    en: 'This account was created without a PIN. We can e-mail a code to its registered address so you can set one.',
    ar: 'أُنشئ هذا الحساب بدون رمز سري. يمكننا إرسال رمز تحقق إلى بريده المسجل لتعيين رمز سري.',
  },
  recoveryUnavailable: {
    en: 'PIN recovery by e-mail is not available yet. Please contact support.',
    ar: 'استعادة الرمز السري عبر البريد غير متاحة حالياً. يرجى التواصل مع الدعم الفني.',
  },
  recoverySent: {
    en: 'If these details match an account, a 6-digit code has been e-mailed to its registered address.',
    ar: 'إذا تطابقت البيانات مع حساب، فقد أُرسل رمز من 6 أرقام إلى بريده المسجل.',
  },
  codeRequired: { en: 'Enter the 6-digit code from your e-mail', ar: 'أدخل الرمز المكوّن من 6 أرقام المرسل إلى بريدك' },
  userExists: { en: 'User already exists', ar: 'اسم المستخدم مسجل بالفعل' },
  emailExists: {
    en: 'This email is already associated with another account',
    ar: 'هذا البريد الإلكتروني مسجل بالفعل بحساب آخر',
  },
  adminDenied: { en: 'Not authorised to create an administrative account', ar: 'غير مصرح بإنشاء حساب إداري بدون صلاحيات معتمدة' },
  unauthorized: { en: 'Sign in required', ar: 'يجب تسجيل الدخول' },
  currentPinRequired: { en: 'Enter your current PIN to set a new one', ar: 'أدخل رمزك السري الحالي لتعيين رمز جديد' },
  forbidden: { en: 'Forbidden', ar: 'غير مصرح' },
  demoPinFixed: {
    en: 'The demo account PIN is fixed and cannot be changed',
    ar: 'الرمز السري للحساب التجريبي ثابت ولا يمكن تغييره',
  },
  notFound: { en: 'User not found', ar: 'المستخدم غير موجود' },
  storageUnavailable: {
    en: 'Sign-in is temporarily unavailable. Please try again in a few minutes.',
    ar: 'تسجيل الدخول غير متاح مؤقتاً. يرجى المحاولة بعد بضع دقائق.',
  },
};

function pickLang(request) {
  const header = request.headers?.get?.('accept-language') || '';
  const cookieLang = request.cookies?.get ? request.cookies.get('finance_app_lang')?.value : '';
  // The UI's own choice (cookie) wins; the browser's Accept-Language is only a fallback.
  if (cookieLang === 'en' || cookieLang === 'ar') return cookieLang;
  return /^en/i.test(header) ? 'en' : 'ar';
}

function fail(request, key, status, extra = {}) {
  const lang = pickLang(request);
  return NextResponse.json(
    { error: MESSAGES[key][lang], code: key, ...extra },
    { status, headers: PRIVATE_HEADERS }
  );
}

// Weak PIN (see src/shared/lib/pinPolicy.js, shared with the client forms): the reason travels with it.
function failWeakPin(request, reason) {
  return NextResponse.json(
    { error: pinWeaknessMessage(reason, pickLang(request)), code: 'pinTooWeak', reason },
    { status: 400, headers: PRIVATE_HEADERS }
  );
}

// "Too many attempts" says how long: in the message (both languages) and as Retry-After, in seconds.
function failTooMany(request, seconds) {
  const wait = Math.max(1, Math.ceil(Number(seconds) || 0));
  return NextResponse.json(
    { error: tooManyAttemptsMessage(wait, pickLang(request)), code: 'tooManyAttempts', retryAfter: wait },
    { status: 429, headers: { ...PRIVATE_HEADERS, 'Retry-After': String(wait) } }
  );
}

// The one place a handler error becomes a response, for every method of this route: a failed read or
// write of the account store (StorageUnavailableError from backend/db) is a temporary outage, 503
// storageUnavailable; anything else is a 500.
function errorResponse(request, err, label) {
  if (err?.code === 'storageUnavailable') {
    console.error(`${label}: storage unavailable:`, err?.cause?.message || err?.message);
    return fail(request, 'storageUnavailable', 503);
  }
  console.error(`${label}:`, err?.message);
  return NextResponse.json({ error: 'Internal Server Error' }, { status: 500, headers: PRIVATE_HEADERS });
}

// Seconds until an address-limiter window (checkRateLimit) lets the next request through.
function limiterWait(limit) {
  return Math.ceil(((Number(limit?.reset) || 0) - Date.now()) / 1000);
}

function clientIp(request) {
  const forwarded = request?.headers?.get?.('x-forwarded-for') || '';
  return forwarded.split(',')[0].trim() || request?.headers?.get?.('x-real-ip') || 'anon';
}

function normalize(value) {
  return typeof value === 'string' ? value.trim().normalize('NFC') : '';
}

function normKey(value) {
  return normalize(value).toLowerCase();
}

function saltOf(hash) {
  return typeof hash === 'string' && hash.startsWith('pbkdf2:') ? hash.split(':')[1] : null;
}

function isDemoAccountName(rawName) {
  return DEMO_NAMES.includes(normKey(rawName));
}

function findUserRecord(users, identifier) {
  const key = normKey(identifier);
  if (!key) return null;
  if (users[key]) return users[key];
  return (
    Object.values(users).find(
      (u) => u && (normKey(u.name) === key || (u.email && normKey(u.email) === key))
    ) || null
  );
}

function findCredential(creds, userRecord, identifier) {
  if (userRecord?.id && creds[userRecord.id]) return creds[userRecord.id];
  if (userRecord?.name && creds[normKey(userRecord.name)]) return creds[normKey(userRecord.name)];
  return creds[normKey(identifier)] || null;
}

async function isAdminSession(request, users) {
  const session = readSession(request);
  if (!session) return false;
  const record = (session.id && users[session.id]) || findUserRecord(users, session.name);
  return record?.role === 'superadmin' || record?.role === 'admin';
}

function sessionResponse(request, { name, email, role, id, keySalt = null }) {
  // SEC-02: the PIN *hash* never leaves the server. `keySalt` is the KDF salt the browser needs
  // to derive its at-rest encryption key; a salt is not a secret and is only sent to a caller
  // that has just proved the PIN.
  const response = NextResponse.json(
    { success: true, name, email: email || '', role: role || 'user', id, keySalt },
    { headers: PRIVATE_HEADERS }
  );
  return setSessionCookies(response, request, { name, id });
}

async function handleDemoLogin(request, name) {
  const users = await getUsers();
  const record = findUserRecord(users, name) || users.user;
  return sessionResponse(request, {
    name: record?.name || name,
    email: '',
    role: 'user',
    id: record?.id || 'demo-user',
  });
}

async function handleRegister(request, { name, email, pin, id, role, adminKey, createdByAdmin }) {
  if (!PIN_RE.test(pin)) return fail(request, 'pinRequired', 400);
  const weak = pinWeakness(pin);
  if (weak) return failWeakPin(request, weak);

  const creds = await getCredentials();
  const users = await getUsers();
  const normName = normKey(name);

  if (users[normName] || creds[normName] || findUserRecord(users, name)) {
    return fail(request, 'userExists', 409);
  }
  if (email && findUserRecord(users, email)) {
    return fail(request, 'emailExists', 409);
  }

  const adminSession = await isAdminSession(request, users);
  if (createdByAdmin && !adminSession) return fail(request, 'adminDenied', 403);
  let finalRole = 'user';
  if (['superadmin', 'admin', 'employee'].includes(role)) {
    const serverAdminKey = process.env.ADMIN_ACTIVATION_KEY;
    const allowed = adminSession || (serverAdminKey && adminKey === serverAdminKey);
    if (!allowed) return fail(request, 'adminDenied', 403);
    finalRole = role;
  }

  const newId = UUID_RE.test(id) && !users[id] && !creds[id] ? id : crypto.randomUUID();
  const hashed = await hashPin(pin);
  creds[newId] = hashed;
  creds[normName] = hashed;
  await saveCredentials(creds);

  const record = {
    id: newId,
    name,
    email: email || '',
    role: finalRole,
    status: 'active',
    created_at: new Date().toISOString(),
  };
  users[normName] = record;
  users[newId] = record;
  await saveUsers(users);

  if (createdByAdmin) {
    return NextResponse.json(
      { success: true, name: record.name, email: record.email, role: record.role, id: record.id },
      { status: 201, headers: PRIVATE_HEADERS }
    );
  }
  return sessionResponse(request, { ...record, keySalt: saltOf(hashed) });
}

async function handleLogin(request, { name, pin }) {
  if (!PIN_RE.test(pin)) return fail(request, 'pinRequired', 401);

  const creds = await getCredentials();
  const users = await getUsers();
  const record = findUserRecord(users, name);
  const rawCredential = findCredential(creds, record, name);
  if (rawCredential !== null && rawCredential !== undefined && typeof rawCredential !== 'string') {
    // A corrupted (non-string) stored credential is never a match and never a server error.
    console.error('Auth: non-string credential record for an account; refusing sign-in');
    await hashPin(pin);
    return fail(request, 'invalidCredentials', 401);
  }
  const storedHash = rawCredential || null;

  if (!record || !storedHash) {
    await hashPin(pin);
    // A real account with no stored credential is an account created before PINs were mandatory.
    // It can be secured without a support ticket, provided the caller proves the registered email.
    if (record && !storedHash && String(record.email || '').trim() && record.status !== 'suspended') {
      // No e-mail hint: the registered address is personal data and must not be shown to whoever
      // types the name.
      return fail(request, 'legacyPin', 403, { migratable: recoveryDeliveryConfigured() });
    }
    return fail(request, 'invalidCredentials', 401);
  }
  if (record.status === 'suspended') return fail(request, 'forbidden', 403);

  const lockKey = recoverySubject(record);
  const lockWait = await accountLockRemaining(lockKey);
  if (lockWait > 0) return failTooMany(request, lockWait);

  const valid = await verifyPinHash(pin, storedHash);
  if (!valid) {
    await recordAuthFailure(lockKey);
    return fail(request, 'invalidCredentials', 401);
  }
  await clearAuthFailures(lockKey);
  if (pin === '0000') {
    // Legacy PIN-less account: secured through an e-mailed one-time code (see action 'recovery-start'
    // and action 'migrate'), never by knowing the address alone.
    const canMigrate = Boolean(String(record.email || '').trim()) && recoveryDeliveryConfigured();
    return fail(request, 'legacyPin', 403, { migratable: canMigrate });
  }

  const id = record.id || crypto.randomUUID();
  let activeHash = storedHash;
  // Legacy plaintext or unsalted SHA-256 record: upgrade it to PBKDF2 on this successful sign-in,
  // so no plaintext PIN stays in the store. Only after the PIN was verified; never on a failure.
  const needsRehash = !storedHash.startsWith('pbkdf2:');
  if (needsRehash || !record.id) {
    const upgraded = needsRehash ? await hashPin(pin) : null;
    // Re-read just before writing to keep the read-modify-write window on the blob short, and only
    // replace keys that still hold the value we verified (a concurrent PIN change wins).
    const fresh = await getCredentials();
    let changed = false;
    if (upgraded) {
      const keys = [...new Set([record.id, normKey(record.name), normKey(name)].filter(Boolean))];
      const stillOld = keys.filter((k) => fresh[k] === storedHash);
      if (stillOld.length) {
        for (const k of stillOld) fresh[k] = upgraded;
        activeHash = upgraded;
        changed = true;
      }
    }
    if (!record.id) {
      record.id = id;
      users[normKey(record.name)] = record;
      users[id] = record;
      fresh[id] = activeHash;
      changed = true;
      await saveUsers(users);
    }
    if (changed) await saveCredentials(fresh);
  }

  return sessionResponse(request, {
    name: record.name,
    email: record.email,
    role: record.role,
    id,
    keySalt: saltOf(activeHash),
  });
}

export async function POST(request) {
  try {
    const body = (await request.json().catch(() => null)) || {};
    const name = normalize(body.name);
    const email = normalize(body.email);
    const pin = normalize(body.pin);
    const id = normalize(body.id);
    const role = normalize(body.role) || 'user';

    if (!name) return fail(request, 'nameRequired', 400);
    if (name.length > 80) return fail(request, 'invalidCredentials', 400);

    if (body.action === 'recovery-start') {
      return await handleRecoveryStart(request, { name, email });
    }

    if (body.action === 'migrate') {
      const users = await getUsers();
      const creds = await getCredentials();
      return await handleLegacyMigration(request, users, creds, {
        name,
        newPin: pin,
        recoveryCode: body.recoveryCode,
      });
    }

    if (isDemoAccountName(name) && !body.isRegister) {
      // AUTH-01: demo accounts also need their PIN (the documented DEMO_PIN seeded by backend/db.js); no PIN-free bypass.
      const demoLimit = await checkRateLimit(`auth:demo:${clientIp(request)}`);
      if (!demoLimit.success) return failTooMany(request, limiterWait(demoLimit));
      const demoUsers = await getUsers();
      const demoRecord = findUserRecord(demoUsers, name) || demoUsers.user;
      const demoHash = findCredential(await getCredentials(), demoRecord, name);
      if (PIN_RE.test(pin) && demoHash && (await verifyPinHash(pin, demoHash))) {
        return sessionResponse(request, {
          name: demoRecord?.name || name,
          email: '',
          role: 'user',
          id: demoRecord?.id || 'demo-user',
        });
      }
      if (!PIN_RE.test(pin)) return fail(request, 'pinRequired', 401);
      return fail(request, 'invalidCredentials', 401);
    }
    if (body.isRegister) {
      return await handleRegister(request, {
        name,
        email,
        pin,
        id,
        role,
        adminKey: body.adminKey,
        createdByAdmin: Boolean(body.createdByAdmin),
      });
    }
    const limit = await checkRateLimit(`auth:login:${clientIp(request)}`);
    if (!limit.success) return failTooMany(request, limiterWait(limit));
    return await handleLogin(request, { name, pin });
  } catch (err) {
    return errorResponse(request, err, 'Auth Error');
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true }, { headers: PRIVATE_HEADERS });
  return clearSessionCookies(response);
}

export async function GET(request) {
  const session = readSession(request);
  if (!session) {
    return NextResponse.json({ success: false, name: null, role: null, id: null }, { headers: PRIVATE_HEADERS });
  }
  try {
    const users = await getUsers();
    const creds = await getCredentials();
    const record = (session.id && users[session.id]) || findUserRecord(users, session.name);
    if (!record && !isDemoAccountName(session.name)) {
      return clearSessionCookies(
        NextResponse.json({ success: false, name: null, role: null, id: null }, { headers: PRIVATE_HEADERS })
      );
    }
    return NextResponse.json(
      {
        success: true,
        name: record?.name || session.name,
        email: record?.email || '',
        role: record?.role || 'user',
        id: record?.id || session.id,
      },
      { headers: PRIVATE_HEADERS }
    );
  } catch (err) {
    return errorResponse(request, err, 'Auth Session Error');
  }
}

async function handleRename(request, session, users, creds, { oldName, newName }) {
  const oldRecord = findUserRecord(users, oldName);
  const sessionRecord = (session.id && users[session.id]) || findUserRecord(users, session.name);
  const isAdmin = sessionRecord?.role === 'superadmin' || sessionRecord?.role === 'admin';
  const ownsTarget = oldRecord && sessionRecord && oldRecord.id === sessionRecord.id;
  if (!oldRecord) return fail(request, 'notFound', 404);
  if (!ownsTarget && !isAdmin) return fail(request, 'forbidden', 403);
  // The shared demo identity keeps its name, so "Try Demo" keeps working for every visitor.
  if (oldRecord.id === 'demo-user' || isDemoAccountName(oldRecord.name)) return fail(request, 'forbidden', 403);

  const normOld = normKey(oldRecord.name);
  const normNew = normKey(newName);
  if (normNew !== normOld && (users[normNew] || creds[normNew])) return fail(request, 'userExists', 409);

  const updated = { ...oldRecord, name: newName };
  delete users[normOld];
  users[normNew] = updated;
  if (updated.id) users[updated.id] = updated;
  await saveUsers(users);

  if (creds[normOld]) {
    creds[normNew] = creds[normOld];
    if (normOld !== normNew) delete creds[normOld];
    await saveCredentials(creds);
  }

  const response = NextResponse.json({ success: true, name: newName, id: updated.id }, { headers: PRIVATE_HEADERS });
  return ownsTarget ? setSessionCookies(response, request, { name: newName, id: updated.id }) : response;
}

async function handlePinChange(request, session, users, creds, { name, id, newPin, currentPin, recoveryCode }) {
  if (!PIN_RE.test(newPin)) return fail(request, 'pinRequired', 400);

  const sessionRecord = (session.id && users[session.id]) || findUserRecord(users, session.name);
  const target = (id && users[id]) || findUserRecord(users, name) || sessionRecord;
  const isAdmin = sessionRecord?.role === 'superadmin' || sessionRecord?.role === 'admin';
  if (!target) return fail(request, 'notFound', 404);
  const ownsTarget = sessionRecord && target.id === sessionRecord.id;
  if (!ownsTarget && !isAdmin) return fail(request, 'forbidden', 403);
  // The demo PIN is a published product constant shared by every visitor; nobody may change it.
  if (target.id === 'demo-user' || isDemoAccountName(target.name)) return fail(request, 'demoPinFixed', 403);
  const weak = pinWeakness(newPin);
  if (weak) return failWeakPin(request, weak);

  const existing = findCredential(creds, target, target.name);
  if (ownsTarget) {
    // Proof for a self-service change: the current PIN, or a one-time code from the account's inbox.
    if (!currentPin && !recoveryCode) return fail(request, 'currentPinRequired', 401);
    const lockKey = recoverySubject(target);
    if (currentPin) {
      const lockWait = await accountLockRemaining(lockKey);
      if (lockWait > 0) return failTooMany(request, lockWait);
      const ok = existing ? await verifyPinHash(normalize(currentPin), existing) : false;
      if (!ok) {
        await recordAuthFailure(lockKey);
        return fail(request, 'invalidCredentials', 401);
      }
    } else if (!(await consumeRecoveryCode(target, recoveryCode))) {
      return fail(request, 'invalidCredentials', 401);
    }
    await clearAuthFailures(lockKey);
  }

  const newHash = await hashPin(newPin);
  creds[normKey(target.name)] = newHash;
  if (target.id) creds[target.id] = newHash;
  await saveCredentials(creds);
  // The owner just proved the account (current PIN or e-mailed code): return the new KDF salt so the
  // browser can re-derive its vault key. An admin changing someone else's PIN gets no salt.
  return NextResponse.json(
    { success: true, ...(ownsTarget ? { keySalt: saltOf(newHash) } : {}) },
    { headers: PRIVATE_HEADERS }
  );
}

/**
 * Step 1 of PIN recovery / first-time PIN setup: e-mail a one-time code to the registered address.
 * The response is identical whether or not the account exists, so it cannot be used to probe names.
 */
async function handleRecoveryStart(request, { name, email }) {
  const ipLimit = await checkRateLimit(`auth:recover-start:${clientIp(request)}`);
  if (!ipLimit.success) return failTooMany(request, limiterWait(ipLimit));
  if (!recoveryDeliveryConfigured()) return fail(request, 'recoveryUnavailable', 503);

  const users = await getUsers();
  const target = findUserRecord(users, name);
  const registered = String(target?.email || '').trim().normalize('NFC').toLowerCase();
  const supplied = String(email || '').trim().normalize('NFC').toLowerCase();
  const eligible =
    target && registered && target.status !== 'suspended' && (!supplied || supplied === registered);

  if (eligible) {
    // Stop anyone from flooding a person's inbox with codes.
    const accountLimit = await checkRateLimit(`auth:recover-start:acct:${recoverySubject(target)}`);
    if (accountLimit.success) await issueRecoveryCode(target, pickLang(request));
  }
  return NextResponse.json(
    { success: true, sent: true, message: MESSAGES.recoverySent[pickLang(request)] },
    { status: 202, headers: PRIVATE_HEADERS }
  );
}

/**
 * First-time PIN setup for accounts created before PINs were mandatory.
 * Proof of ownership is a one-time code sent to the registered e-mail (see handleRecoveryStart).
 */
async function handleLegacyMigration(request, users, creds, { name, newPin, recoveryCode }) {
  if (!PIN_RE.test(newPin)) return fail(request, 'pinRequired', 400);
  const weak = pinWeakness(newPin);
  if (weak) return failWeakPin(request, weak);

  const limit = await checkRateLimit(`auth:migrate:${clientIp(request)}`);
  if (!limit.success) return failTooMany(request, limiterWait(limit));
  if (!recoveryCode) return fail(request, 'codeRequired', 401);

  const target = findUserRecord(users, name);
  const newHash = await hashPin(newPin);
  if (!target || !(await consumeRecoveryCode(target, recoveryCode))) {
    return fail(request, 'invalidCredentials', 401);
  }
  if (target.status === 'suspended') return fail(request, 'forbidden', 403);

  const id = target.id || crypto.randomUUID();
  creds[normKey(target.name)] = newHash;
  creds[id] = newHash;
  if (!target.id) {
    target.id = id;
    users[normKey(target.name)] = target;
    users[id] = target;
    await saveUsers(users);
  }
  await saveCredentials(creds);
  await clearAuthFailures(recoverySubject(target));

  return sessionResponse(request, {
    name: target.name,
    email: target.email,
    role: target.role,
    id,
    keySalt: saltOf(newHash),
  });
}

async function handleSelfServiceRecovery(request, users, creds, { name, newPin, recoveryCode }) {
  if (!PIN_RE.test(newPin)) return fail(request, 'pinRequired', 400);
  const weak = pinWeakness(newPin);
  if (weak) return failWeakPin(request, weak);
  const limit = await checkRateLimit(`auth:recover:${clientIp(request)}`);
  if (!limit.success) return failTooMany(request, limiterWait(limit));
  const target = findUserRecord(users, name);
  // Do the same work on every branch so "no such account" and "wrong code" look identical.
  const newHash = await hashPin(newPin);
  if (!target || !(await consumeRecoveryCode(target, recoveryCode))) {
    return fail(request, 'invalidCredentials', 401);
  }
  creds[normKey(target.name)] = newHash;
  if (target.id) creds[target.id] = newHash;
  await saveCredentials(creds);
  await clearAuthFailures(recoverySubject(target));
  return NextResponse.json({ success: true }, { headers: PRIVATE_HEADERS });
}

export async function PUT(request) {
  const session = readSession(request);
  try {
    const body = (await request.json().catch(() => null)) || {};
    const users = await getUsers();
    const creds = await getCredentials();
    if (!session) {
      // Logged-out recovery: allowed only with a one-time code from the account's inbox.
      if (body.name && body.newPin && body.recoveryCode) {
        return await handleSelfServiceRecovery(request, users, creds, {
          name: normalize(body.name),
          newPin: normalize(body.newPin),
          recoveryCode: body.recoveryCode,
        });
      }
      return fail(request, 'unauthorized', 401);
    }
    if (body.oldName && body.newName) {
      const newName = normalize(body.newName);
      if (!newName || newName.length > 80) return fail(request, 'nameRequired', 400);
      return await handleRename(request, session, users, creds, { oldName: normalize(body.oldName), newName });
    }
    return await handlePinChange(request, session, users, creds, {
      name: normalize(body.name),
      id: normalize(body.id),
      newPin: normalize(body.newPin),
      currentPin: body.currentPin,
      recoveryCode: body.recoveryCode,
    });
  } catch (err) {
    return errorResponse(request, err, 'Auth Update Error');
  }
}
