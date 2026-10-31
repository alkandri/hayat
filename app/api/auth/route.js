export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getCredentials, saveCredentials, getUsers, saveUsers } from '../../../backend/db';
import { hashPin, verifyPinHash } from './authUtils';

export async function POST(request) {
  try {
    const body = await request.json();
    let { name, pin, id, isRegister, role, adminKey } = body;
    name = typeof name === 'string' ? name.trim().normalize('NFC') : '';
    pin = typeof pin === 'string' ? pin.trim().normalize('NFC') : '';
    id = typeof id === 'string' ? id.trim() : '';
    role = typeof role === 'string' ? role.trim() : 'user';
    
    if (!name) {
      return NextResponse.json({ error: 'الاسم مطلوب لتسجيل الدخول' }, { status: 400 });
    }

    const isDemoUser = ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'guest', 'ضيف', 'user'].includes(name.toLowerCase()) || name.toLowerCase().includes('demo') || name.toLowerCase().includes('تجريب');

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
          return NextResponse.json({ error: 'غير مصرح بإنشاء حساب إداري بدون صلاحيات معتمدة' }, { status: 403 });
        }
      }

      const pinToSave = pin || "0000";
      const keyToSave = id || credKey;
      const hashed = await hashPin(pinToSave);
      creds[keyToSave] = hashed;
      if (id) {
        creds[normName] = hashed;
      }
      await saveCredentials(creds);
      credKey = keyToSave;

      // Save user record on server
      users[normName] = {
        id: id || credKey,
        name,
        role: finalRole,
        status: 'active',
        created_at: new Date().toISOString()
      };
      if (id) users[id] = users[normName];
      await saveUsers(users);
    } else {
      const candidatePin = pin || "0000";
      const isValid = await verifyPinHash(candidatePin, creds[credKey]);
      if (!isValid && !isDemoUser) {
        if (!pin) {
          return NextResponse.json({ error: 'الرمز السري مطلوب لتسجيل الدخول' }, { status: 401, headers: { 'Cache-Control': 'no-store, private' } });
        }
        return NextResponse.json({ error: 'الرمز السري غير صحيح' }, { status: 401, headers: { 'Cache-Control': 'no-store, private' } });
      }
      if (id) {
        if (!users[normName]) {
          users[normName] = {
            id,
            name,
            role: 'user',
            status: 'active',
            created_at: new Date().toISOString()
          };
        } else {
          users[normName].id = id;
        }
        users[id] = users[normName];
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
    const resolvedId = id || userRecord?.id || null;
    
    const response = NextResponse.json(
      { success: true, name, role: resolvedRole, salt, id: resolvedId },
      { headers: { 'Cache-Control': 'no-store, private' } }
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
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500, headers: { 'Cache-Control': 'no-store, private' } });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store, private' } });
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

    let salt = null;
    let role = 'user';
    let userRecord = null;
    try {
      const creds = await getCredentials();
      const users = await getUsers();
      const normName = name.toLowerCase();
      const credKey = Object.keys(creds).find(k => k.trim().normalize('NFC').toLowerCase() === normName) || name;
      const storedHash = creds[credKey];
      if (storedHash && storedHash.startsWith('pbkdf2:')) {
        salt = storedHash.split(':')[1];
      }
      userRecord = users[normName] || (cookieId ? users[cookieId] : null) || Object.values(users).find(u => (u?.name || '').toLowerCase() === normName);
      if (userRecord?.role) {
        role = userRecord.role;
      }
    } catch (e) {}

    return NextResponse.json(
      { success: true, name, role, salt, id: cookieId || userRecord?.id || null },
      { headers: { 'Cache-Control': 'no-store, private' } }
    );
  }
  return NextResponse.json(
    { success: false, name: null, role: null },
    { headers: { 'Cache-Control': 'no-store, private' } }
  );
}

export async function PUT(request) {
  try {
    const body = await request.json();
    let { name, newPin, id, oldName, newName } = body;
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

      const response = NextResponse.json({ success: true, name: newName });
      response.cookies.set({
        name: 'finance_session',
        value: encodeURIComponent(newName),
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
        maxAge: 60 * 60 * 24 * 7 // 1 week
      });
      return response;
    }

    // Handle PIN update
    name = typeof name === 'string' ? name.trim().normalize('NFC') : '';
    newPin = typeof newPin === 'string' ? newPin.trim().normalize('NFC') : '';
    id = typeof id === 'string' ? id.trim() : '';

    const normName = name.toLowerCase();
    let credKey = null;
    if (id && creds[id]) {
      credKey = id;
    } else {
      credKey = Object.keys(creds).find(k => k.trim().normalize('NFC').toLowerCase() === normName) || (id || name);
    }
    
    if (!creds[credKey]) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    
    const newHash = await hashPin(newPin);
    creds[credKey] = newHash;
    if (id) creds[id] = newHash;
    if (normName) creds[normName] = newHash;
    await saveCredentials(creds);
    
    const storedHash = creds[credKey];
    let salt = null;
    if (storedHash && storedHash.startsWith('pbkdf2:')) {
      salt = storedHash.split(':')[1];
    }
    
    return NextResponse.json({ success: true, salt });
  } catch (err) {
    console.error('Auth Update Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

