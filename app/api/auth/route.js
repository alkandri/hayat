export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getCredentials, saveCredentials, getUsers, saveUsers } from '../../../backend/db';
import { hashPin, verifyPinHash } from './authUtils';
import { readSession, setSessionCookies, clearSessionCookies } from '../_lib/session';
import { checkRateLimit } from '../../../src/shared/lib/ratelimit';

const PRIVATE_HEADERS = {
  'Cache-Control': 'private, no-store, no-cache, must-revalidate',
};

const PIN_RE = /^[0-9]{4,6}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEMO_NAMES = ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'user'];

const MESSAGES = {
  nameRequired: { en: 'Name is required', ar: 'الاسم مطلوب لتسجيل الدخول' },
  pinRequired: { en: 'A 4 to 6 digit PIN is required', ar: 'الرمز السري مطلوب ويجب أن يتكون من 4 إلى 6 أرقام' },
  pinTooWeak: { en: 'Choose a PIN other than 0000', ar: 'اختر رمزاً سرياً غير 0000' },
  invalidCredentials: { en: 'Invalid username or PIN', ar: 'اسم المستخدم أو الرمز السري غير صحيح' },
  legacyPin: {
    en: 'This account was created without a PIN. Contact support to secure it before signing in.',
    ar: 'تم إنشاء هذا الحساب بدون رمز سري. تواصل مع الدعم لتأمينه قبل تسجيل الدخول.',
  },
  userExists: { en: 'User already exists', ar: 'اسم المستخدم مسجل بالفعل' },
  emailExists: {
    en: 'This email is already associated with another account',
    ar: 'هذا البريد الإلكتروني مسجل بالفعل بحساب آخر',
  },
  adminDenied: { en: 'Not authorised to create an administrative account', ar: 'غير مصرح بإنشاء حساب إداري بدون صلاحيات معتمدة' },
  unauthorized: { en: 'Sign in required', ar: 'يجب تسجيل الدخول' },
  currentPinRequired: { en: 'Enter your current PIN to set a new one', ar: 'أدخل رمزك السري الحالي لتعيين رمز جديد' },
  tooManyAttempts: { en: 'Too many attempts. Try again in a moment.', ar: 'محاولات كثيرة. يرجى المحاولة بعد قليل.' },
  forbidden: { en: 'Forbidden', ar: 'غير مصرح' },
  notFound: { en: 'User not found', ar: 'المستخدم غير موجود' },
};

function pickLang(request) {
  const header = request.headers?.get?.('accept-language') || '';
  const cookieLang = request.cookies?.get ? request.cookies.get('finance_app_lang')?.value : '';
  return cookieLang === 'en' || /^en/i.test(header) ? 'en' : 'ar';
}

function fail(request, key, status, extra = {}) {
  const lang = pickLang(request);
  return NextResponse.json(
    { error: MESSAGES[key][lang], code: key, ...extra },
    { status, headers: PRIVATE_HEADERS }
  );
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
  if (pin === '0000') return fail(request, 'pinTooWeak', 400);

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
  const storedHash = findCredential(creds, record, name);

  if (!record || !storedHash) {
    await hashPin(pin);
    return fail(request, 'invalidCredentials', 401);
  }
  if (record.status === 'suspended') return fail(request, 'forbidden', 403);

  const valid = await verifyPinHash(pin, storedHash);
  if (!valid) return fail(request, 'invalidCredentials', 401);
  if (pin === '0000') return fail(request, 'legacyPin', 403);

  const id = record.id || crypto.randomUUID();
  if (!record.id) {
    record.id = id;
    users[normKey(record.name)] = record;
    users[id] = record;
    creds[id] = storedHash;
    await saveUsers(users);
    await saveCredentials(creds);
  }

  return sessionResponse(request, {
    name: record.name,
    email: record.email,
    role: record.role,
    id,
    keySalt: saltOf(storedHash),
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

    if (isDemoAccountName(name) && !body.isRegister) {
      // AUTH-01: demo accounts also need their PIN (the demo PIN is 1234); no PIN-free bypass.
      const demoLimit = await checkRateLimit(`auth:demo:${clientIp(request)}`);
      if (!demoLimit.success) return fail(request, 'tooManyAttempts', 429);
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
      return handleRegister(request, {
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
    if (!limit.success) return fail(request, 'tooManyAttempts', 429);
    return handleLogin(request, { name, pin });
  } catch (err) {
    console.error('Auth Error:', err?.message);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500, headers: PRIVATE_HEADERS });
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
    console.error('Auth Session Error:', err?.message);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500, headers: PRIVATE_HEADERS });
  }
}

async function handleRename(request, session, users, creds, { oldName, newName }) {
  const oldRecord = findUserRecord(users, oldName);
  const sessionRecord = (session.id && users[session.id]) || findUserRecord(users, session.name);
  const isAdmin = sessionRecord?.role === 'superadmin' || sessionRecord?.role === 'admin';
  const ownsTarget = oldRecord && sessionRecord && oldRecord.id === sessionRecord.id;
  if (!oldRecord) return fail(request, 'notFound', 404);
  if (!ownsTarget && !isAdmin) return fail(request, 'forbidden', 403);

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

async function handlePinChange(request, session, users, creds, { name, id, newPin, currentPin }) {
  if (!PIN_RE.test(newPin)) return fail(request, 'pinRequired', 400);
  if (newPin === '0000') return fail(request, 'pinTooWeak', 400);

  const sessionRecord = (session.id && users[session.id]) || findUserRecord(users, session.name);
  const target = (id && users[id]) || findUserRecord(users, name) || sessionRecord;
  const isAdmin = sessionRecord?.role === 'superadmin' || sessionRecord?.role === 'admin';
  if (!target) return fail(request, 'notFound', 404);
  const ownsTarget = sessionRecord && target.id === sessionRecord.id;
  if (!ownsTarget && !isAdmin) return fail(request, 'forbidden', 403);

  const existing = findCredential(creds, target, target.name);
  if (ownsTarget) {
    if (!currentPin) return fail(request, 'currentPinRequired', 401);
    const ok = existing ? await verifyPinHash(normalize(currentPin), existing) : false;
    if (!ok) return fail(request, 'invalidCredentials', 401);
  }

  const newHash = await hashPin(newPin);
  creds[normKey(target.name)] = newHash;
  if (target.id) creds[target.id] = newHash;
  await saveCredentials(creds);
  return NextResponse.json({ success: true }, { headers: PRIVATE_HEADERS });
}

async function handleSelfServiceRecovery(request, users, creds, { name, newPin, recoveryEmail }) {
  if (!PIN_RE.test(newPin)) return fail(request, 'pinRequired', 400);
  if (newPin === '0000') return fail(request, 'pinTooWeak', 400);
  const target = findUserRecord(users, name);
  const registered = String(target?.email || '').trim().normalize('NFC').toLowerCase();
  const supplied = String(recoveryEmail || '').trim().normalize('NFC').toLowerCase();
  // Do the same work on every branch so "no such account" and "wrong email" look identical.
  const newHash = await hashPin(newPin);
  if (!target || !registered || !supplied || registered !== supplied) {
    const limit = await checkRateLimit(`auth:recover:${clientIp(request)}`);
    if (!limit.success) return fail(request, 'tooManyAttempts', 429);
    return fail(request, 'invalidCredentials', 401);
  }
  creds[normKey(target.name)] = newHash;
  if (target.id) creds[target.id] = newHash;
  await saveCredentials(creds);
  return NextResponse.json({ success: true }, { headers: PRIVATE_HEADERS });
}

export async function PUT(request) {
  const session = readSession(request);
  try {
    const body = (await request.json().catch(() => null)) || {};
    const users = await getUsers();
    const creds = await getCredentials();
    if (!session) {
      // Logged-out recovery: allowed only with the account's registered email as proof.
      if (body.name && body.newPin && body.recoveryEmail) {
        return handleSelfServiceRecovery(request, users, creds, {
          name: normalize(body.name),
          newPin: normalize(body.newPin),
          recoveryEmail: body.recoveryEmail,
        });
      }
      return fail(request, 'unauthorized', 401);
    }
    if (body.oldName && body.newName) {
      const newName = normalize(body.newName);
      if (!newName || newName.length > 80) return fail(request, 'nameRequired', 400);
      return handleRename(request, session, users, creds, { oldName: normalize(body.oldName), newName });
    }
    return handlePinChange(request, session, users, creds, {
      name: normalize(body.name),
      id: normalize(body.id),
      newPin: normalize(body.newPin),
      currentPin: body.currentPin,
    });
  } catch (err) {
    console.error('Auth Update Error:', err?.message);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500, headers: PRIVATE_HEADERS });
  }
}
