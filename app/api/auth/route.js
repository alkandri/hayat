export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getCredentials, saveCredentials, getUsers, saveUsers } from '../../../backend/db';
import { hashPin, verifyPinHash } from './authUtils';

const PRIVATE_HEADERS = {
  'Cache-Control': 'private, no-store, no-cache, must-revalidate',
};

function isDemoAccountName(rawName) {
  if (!rawName || typeof rawName !== 'string') return false;
  const lower = rawName.trim().normalize('NFC').toLowerCase();
  return (
    ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'guest', 'ضيف', 'user'].includes(lower) ||
    lower.includes('demo') ||
    lower.includes('تجريب')
  );
}

function resolveCanonicalUserId({ id, userRecord, normName, isDemoUser }) {
  if (id && typeof id === 'string' && id.trim()) return id.trim();
  if (userRecord?.id && typeof userRecord.id === 'string' && userRecord.id.trim()) {
    return userRecord.id.trim();
  }
  if (isDemoUser) {
    const slug = (normName || 'user').replace(/[^a-z0-9\u0600-\u06FF]+/gi, '-').replace(/^-+|-+$/g, '') || 'user';
    return `demo-${slug}`;
  }
  return crypto.randomUUID();
}

export async function POST(request) {
  try {
    const body = await request.json();
    let { name, email, pin, id, isRegister, role, adminKey, hasCustomPin, existingHash } = body;
    name = typeof name === 'string' ? name.trim().normalize('NFC') : '';
    email = typeof email === 'string' ? email.trim().normalize('NFC') : '';
    pin = typeof pin === 'string' ? pin.trim().normalize('NFC') : '';
    id = typeof id === 'string' ? id.trim() : '';
    role = typeof role === 'string' ? role.trim() : 'user';
    existingHash = typeof existingHash === 'string' && existingHash.startsWith('pbkdf2:') ? existingHash.trim() : '';
    
    if (!name) {
      return NextResponse.json({ error: 'الاسم مطلوب لتسجيل الدخول' }, { status: 400, headers: PRIVATE_HEADERS });
    }

    const isDemoUser = isDemoAccountName(name);

    const creds = await getCredentials();
    const users = await getUsers();
    const normName = name.toLowerCase();

    // Check credentials by stable id first, then by normalized name
    let credKey = null;
    if (id && creds[id]) {
      credKey = id;
    } else {
      credKey = Object.keys(creds).find(k => k.trim().normalize('NFC').toLowerCase() === normName) || (id || name);
    }

    // Q3 Cold-Start Protection: If a custom-PIN account hits a cold container without supplying its real PIN,
    // NEVER auto-seed '0000' into creds (which previously locked out the user's real PIN like 9911).
    if (!isRegister && !creds[credKey] && hasCustomPin && (!pin || pin === '0000') && !isDemoUser) {
      return NextResponse.json({ error: 'الرمز السري مطلوب لتسجيل الدخول' }, { status: 401, headers: PRIVATE_HEADERS });
    }
    
    // If registration or user does not exist in credentials, create/update them
    if (isRegister || !creds[credKey]) {
      let finalRole = 'user';
      if (['superadmin', 'admin', 'employee'].includes(role)) {
        // Elevated roles require either active admin session or matching server ADMIN_ACTIVATION_KEY
        const sessionCookie = request.cookies?.get ? request.cookies.get('finance_session') : null;
        let isSessionAdmin = false;
        if (sessionCookie?.value) {
          try {
            const sessionName = decodeURIComponent(sessionCookie.value).toLowerCase();
            const sessionUser = users[sessionName] || Object.values(users).find(u => (u?.name || '').toLowerCase() === sessionName);
            if (sessionUser && (sessionUser.role === 'superadmin' || sessionUser.role === 'admin')) {
              isSessionAdmin = true;
            }
          } catch (e) {}
        }

        const serverAdminKey = process.env.ADMIN_ACTIVATION_KEY;
        if (isSessionAdmin || (serverAdminKey && adminKey === serverAdminKey)) {
          finalRole = role;
        } else {
          return NextResponse.json({ error: 'غير مصرح بإنشاء حساب إداري بدون صلاحيات معتمدة' }, { status: 403, headers: PRIVATE_HEADERS });
        }
      }

      const ensuredId = resolveCanonicalUserId({ id, userRecord: users[normName], normName, isDemoUser });
      const pinToSave = pin || "0000";
      const keyToSave = id || ensuredId;
      let hashed;
      if (existingHash) {
        const matchesClientHash = await verifyPinHash(pinToSave, existingHash);
        if (!isRegister && !matchesClientHash && !isDemoUser) {
          return NextResponse.json({ error: 'الرمز السري غير صحيح' }, { status: 401, headers: PRIVATE_HEADERS });
        }
        hashed = matchesClientHash ? existingHash : await hashPin(pinToSave);
      } else {
        hashed = await hashPin(pinToSave);
      }
      creds[keyToSave] = hashed;
      creds[normName] = hashed;
      await saveCredentials(creds);
      credKey = keyToSave;

      // Save user record on server
      const prevRecord = users[normName] || (id ? users[id] : null) || null;
      users[normName] = {
        id: ensuredId,
        name,
        email: email || prevRecord?.email || '',
        role: finalRole,
        status: 'active',
        created_at: prevRecord?.created_at || new Date().toISOString()
      };
      users[ensuredId] = users[normName];
      await saveUsers(users);
    } else {
      const candidatePin = pin || "0000";
      const isValid = await verifyPinHash(candidatePin, creds[credKey]);
      if (!isValid && !isDemoUser) {
        if (!pin) {
          return NextResponse.json({ error: 'الرمز السري مطلوب لتسجيل الدخول' }, { status: 401, headers: PRIVATE_HEADERS });
        }
        return NextResponse.json({ error: 'الرمز السري غير صحيح' }, { status: 401, headers: PRIVATE_HEADERS });
      }
      const existingRecord = users[normName] || (id ? users[id] : null) || Object.values(users).find(u => (u?.name || '').toLowerCase() === normName);
      const ensuredId = resolveCanonicalUserId({ id, userRecord: existingRecord, normName, isDemoUser });
      if (!users[normName] || users[normName].id !== ensuredId || !users[ensuredId] || (email && !users[normName].email)) {
        users[normName] = {
          ...(existingRecord || {}),
          id: ensuredId,
          name: existingRecord?.name || name,
          email: email || existingRecord?.email || '',
          role: existingRecord?.role || 'user',
          status: existingRecord?.status || 'active',
          created_at: existingRecord?.created_at || new Date().toISOString()
        };
        users[ensuredId] = users[normName];
        await saveUsers(users);
      }
    }

    const storedHash = creds[credKey];
    let salt = null;
    if (storedHash && storedHash.startsWith('pbkdf2:')) {
      salt = storedHash.split(':')[1];
    }

    const userRecord = users[normName] || (id ? users[id] : null) || Object.values(users).find(u => (u?.name || '').toLowerCase() === normName);
    const resolvedRole = userRecord?.role || 'user';
    const resolvedId = resolveCanonicalUserId({ id, userRecord, normName, isDemoUser });
    
    const response = NextResponse.json(
      { success: true, name, email: userRecord?.email || email || '', role: resolvedRole, salt, id: resolvedId },
      { headers: PRIVATE_HEADERS }
    );
    
    const isHttps = request.headers?.get?.('x-forwarded-proto') === 'https' || (request.url || '').startsWith('https://');
    const cookieSecure = process.env.NODE_ENV === 'production' && isHttps;

    // Set HTTP-only cookie (must be URL-encoded to comply with ByteString / ASCII header requirements)
    response.cookies.set({
      name: 'finance_session',
      value: encodeURIComponent(name),
      httpOnly: true,
      secure: cookieSecure,
      sameSite: 'strict',
      path: '/',
      maxAge: 60 * 60 * 24 * 7 // 1 week
    });
    if (resolvedId) {
      response.cookies.set({
        name: 'finance_session_id',
        value: encodeURIComponent(resolvedId),
        httpOnly: true,
        secure: cookieSecure,
        sameSite: 'strict',
        path: '/',
        maxAge: 60 * 60 * 24 * 7 // 1 week
      });
    }

    return response;
  } catch (err) {
    console.error('Auth Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500, headers: PRIVATE_HEADERS });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true }, { headers: PRIVATE_HEADERS });
  response.cookies.delete('finance_session');
  response.cookies.delete('finance_session_id');
  return response;
}

export async function GET(request) {
  const sessionCookie = request.cookies?.get ? request.cookies.get('finance_session') : null;
  const sessionIdCookie = request.cookies?.get ? request.cookies.get('finance_session_id') : null;
  if (sessionCookie?.value) {
    let name = sessionCookie.value;
    let cookieId = sessionIdCookie?.value || null;
    try {
      name = decodeURIComponent(name);
      if (cookieId) cookieId = decodeURIComponent(cookieId);
    } catch (e) {}

    const normName = (name || '').trim().normalize('NFC').toLowerCase();
    const isDemoUser = isDemoAccountName(name);
    let salt = null;
    let role = 'user';
    let userRecord = null;
    try {
      const creds = await getCredentials();
      const users = await getUsers();
      const credKey = Object.keys(creds).find(k => k.trim().normalize('NFC').toLowerCase() === normName) || name;
      const storedHash = creds[credKey];
      if (storedHash && storedHash.startsWith('pbkdf2:')) {
        salt = storedHash.split(':')[1];
      }
      userRecord =
        users[normName] ||
        (cookieId ? users[cookieId] : null) ||
        Object.values(users).find(u => (u?.name || '').trim().normalize('NFC').toLowerCase() === normName);
      if (userRecord?.role) {
        role = userRecord.role;
      }
    } catch (e) {}

    const resolvedId = resolveCanonicalUserId({
      id: cookieId || '',
      userRecord,
      normName,
      isDemoUser
    });

    const response = NextResponse.json(
      { success: true, name, email: userRecord?.email || '', role, salt, id: resolvedId },
      { headers: PRIVATE_HEADERS }
    );

    if ((!cookieId || cookieId !== resolvedId) && resolvedId) {
      const isHttps = request.headers?.get?.('x-forwarded-proto') === 'https' || (request.url || '').startsWith('https://');
      const cookieSecure = process.env.NODE_ENV === 'production' && isHttps;
      response.cookies.set({
        name: 'finance_session_id',
        value: encodeURIComponent(resolvedId),
        httpOnly: true,
        secure: cookieSecure,
        sameSite: 'strict',
        path: '/',
        maxAge: 60 * 60 * 24 * 7 // 1 week
      });
    }

    return response;
  }
  return NextResponse.json(
    { success: false, name: null, role: null, id: null },
    { headers: PRIVATE_HEADERS }
  );
}

export async function PUT(request) {
  try {
    const body = await request.json();
    let { name, newPin, id, oldName, newName, existingHash } = body;
    existingHash = typeof existingHash === 'string' && existingHash.startsWith('pbkdf2:') ? existingHash.trim() : '';
    const creds = await getCredentials();
    const users = await getUsers();

    // Handle Rename
    if (oldName && newName) {
      const normOld = oldName.trim().normalize('NFC').toLowerCase();
      const normNew = newName.trim().normalize('NFC').toLowerCase();
      if (users[normOld]) {
        users[normNew] = { ...users[normOld], name: newName };
        if (id) users[normNew].id = id;
        delete users[normOld];
      } else {
        users[normNew] = {
          id: id || crypto.randomUUID(),
          name: newName,
          role: 'user',
          status: 'active',
          created_at: new Date().toISOString()
        };
      }
      if (id) {
        users[id] = users[normNew];
      }
      await saveUsers(users);

      // Migrate credentials
      if (creds[normOld]) {
        creds[normNew] = creds[normOld];
        if (normOld !== normNew) delete creds[normOld];
      }
      if (id && creds[id]) {
        creds[normNew] = creds[id];
      }
      await saveCredentials(creds);

      const resolvedRenameId = users[normNew]?.id || id || null;
      const isHttps = request.headers?.get?.('x-forwarded-proto') === 'https' || (request.url || '').startsWith('https://');
      const cookieSecure = process.env.NODE_ENV === 'production' && isHttps;
      const response = NextResponse.json({ success: true, name: newName, id: resolvedRenameId }, { headers: PRIVATE_HEADERS });
      response.cookies.set({
        name: 'finance_session',
        value: encodeURIComponent(newName),
        httpOnly: true,
        secure: cookieSecure,
        sameSite: 'strict',
        path: '/',
        maxAge: 60 * 60 * 24 * 7 // 1 week
      });
      if (resolvedRenameId) {
        response.cookies.set({
          name: 'finance_session_id',
          value: encodeURIComponent(resolvedRenameId),
          httpOnly: true,
          secure: cookieSecure,
          sameSite: 'strict',
          path: '/',
          maxAge: 60 * 60 * 24 * 7 // 1 week
        });
      }
      return response;
    }

    // Handle PIN update (also self-heals on cold-start serverless containers where /tmp creds reset)
    name = typeof name === 'string' ? name.trim().normalize('NFC') : '';
    newPin = typeof newPin === 'string' ? newPin.trim().normalize('NFC') : '';
    id = typeof id === 'string' ? id.trim() : '';

    if (!name && !id) {
      return NextResponse.json({ error: 'User not found' }, { status: 404, headers: PRIVATE_HEADERS });
    }

    const normName = name.toLowerCase();
    let credKey = null;
    if (id && creds[id]) {
      credKey = id;
    } else {
      credKey = Object.keys(creds).find(k => k.trim().normalize('NFC').toLowerCase() === normName) || (id || normName || name);
    }
    
    const newHash =
      existingHash && (await verifyPinHash(newPin || '0000', existingHash))
        ? existingHash
        : await hashPin(newPin || '0000');
    creds[credKey] = newHash;
    if (id) creds[id] = newHash;
    if (normName) creds[normName] = newHash;
    await saveCredentials(creds);

    if (normName && !users[normName]) {
      const ensuredId = id || crypto.randomUUID();
      users[normName] = {
        id: ensuredId,
        name,
        role: 'user',
        status: 'active',
        created_at: new Date().toISOString()
      };
      users[ensuredId] = users[normName];
      await saveUsers(users);
    }
    
    const storedHash = creds[credKey];
    let salt = null;
    if (storedHash && storedHash.startsWith('pbkdf2:')) {
      salt = storedHash.split(':')[1];
    }
    
    return NextResponse.json({ success: true, salt }, { headers: PRIVATE_HEADERS });
  } catch (err) {
    console.error('Auth Update Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500, headers: PRIVATE_HEADERS });
  }
}

