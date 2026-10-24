export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getUserData, saveUserData, getCredentials, saveCredentials, getUsers } from '../../../../backend/db';

const PRIVATE_HEADERS = { 'Cache-Control': 'no-store, private' };
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request) {
  const sessionCookie = request.cookies?.get ? request.cookies.get('finance_session') : null;
  const sessionIdCookie = request.cookies?.get ? request.cookies.get('finance_session_id') : null;
  if (!sessionCookie) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_HEADERS });
  }

  try {
    let rawUser = sessionCookie.value;
    let rawSessionId = sessionIdCookie?.value || '';
    try { rawUser = decodeURIComponent(rawUser); } catch(e){}
    try { if (rawSessionId) rawSessionId = decodeURIComponent(rawSessionId); } catch(e){}
    const requestedId = request.headers.get('x-user-id') || rawUser;

    // Cross-Account Isolation Enforcement:
    // Session user must own the requested data or be an administrator
    const users = await getUsers();
    const normSession = (rawUser || '').trim().normalize('NFC').toLowerCase();
    const normSessionId = (rawSessionId || '').trim().toLowerCase();
    const sessionUser = users[normSession] || (normSessionId ? users[normSessionId] : null) || Object.values(users).find(u => (u?.name || '').trim().normalize('NFC').toLowerCase() === normSession);
    const isAdmin = sessionUser?.role === 'superadmin' || sessionUser?.role === 'admin';

    const normReq = (requestedId || '').trim().normalize('NFC').toLowerCase();
    const isUnclaimedClientUuid = UUID_RE.test(normReq) && (!users[normReq] || (users[normReq]?.name || '').trim().normalize('NFC').toLowerCase() === normSession);
    const isOwner = (normReq === normSession) || (normSessionId && normReq === normSessionId) || (sessionUser?.id && sessionUser.id.toLowerCase() === normReq) || isUnclaimedClientUuid;

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: 'Forbidden: Cross-account data access denied' }, { status: 403, headers: PRIVATE_HEADERS });
    }

    let userData = await getUserData(requestedId);
    if (!userData && rawUser) {
      userData = await getUserData(rawUser);
    }
    if (!userData && sessionUser?.name) {
      userData = await getUserData(sessionUser.name);
    }
    if (!userData && sessionUser?.id) {
      userData = await getUserData(sessionUser.id);
    }

    if (!userData) {
      return NextResponse.json(null, { status: 200, headers: PRIVATE_HEADERS });
    }
    return NextResponse.json(userData, { headers: PRIVATE_HEADERS });
  } catch (err) {
    console.error('Data Get Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500, headers: PRIVATE_HEADERS });
  }
}

export async function POST(request) {
  const sessionCookie = request.cookies?.get ? request.cookies.get('finance_session') : null;
  const sessionIdCookie = request.cookies?.get ? request.cookies.get('finance_session_id') : null;
  if (!sessionCookie) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_HEADERS });
  }

  try {
    let rawUser = sessionCookie.value;
    let rawSessionId = sessionIdCookie?.value || '';
    try { rawUser = decodeURIComponent(rawUser); } catch(e){}
    try { if (rawSessionId) rawSessionId = decodeURIComponent(rawSessionId); } catch(e){}
    const targetUserId = request.headers.get('x-user-id') || rawUser;
    
    // Cross-Account Isolation Enforcement:
    const users = await getUsers();
    const normSession = (rawUser || '').trim().normalize('NFC').toLowerCase();
    const normSessionId = (rawSessionId || '').trim().toLowerCase();
    const sessionUser = users[normSession] || (normSessionId ? users[normSessionId] : null) || Object.values(users).find(u => (u?.name || '').trim().normalize('NFC').toLowerCase() === normSession);
    const isAdmin = sessionUser?.role === 'superadmin' || sessionUser?.role === 'admin';

    const normTarget = (targetUserId || '').trim().normalize('NFC').toLowerCase();
    const isUnclaimedClientUuid = UUID_RE.test(normTarget) && (!users[normTarget] || (users[normTarget]?.name || '').trim().normalize('NFC').toLowerCase() === normSession);
    const isOwner = (normTarget === normSession) || (normSessionId && normTarget === normSessionId) || (sessionUser?.id && sessionUser.id.toLowerCase() === normTarget) || isUnclaimedClientUuid;

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: 'Forbidden: Cross-account data modification denied' }, { status: 403, headers: PRIVATE_HEADERS });
    }

    const incoming = await request.json();
    
    // Server-side validation
    if (typeof incoming !== 'object' || incoming === null) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400, headers: PRIVATE_HEADERS });
    }

    let finalData = incoming;
    if (incoming._delta && incoming.section) {
      const existing = (await getUserData(targetUserId)) || (rawUser ? await getUserData(rawUser) : null) || {};
      finalData = {
        ...existing,
        [incoming.section]: incoming.data,
        _updatedAt: incoming._updatedAt || Date.now(),
      };
    } else if (!finalData._updatedAt) {
      finalData = { ...finalData, _updatedAt: Date.now() };
    }
    
    if (finalData.name && finalData.name !== targetUserId && finalData.name !== rawUser) {
      return NextResponse.json({ error: 'Cannot modify username' }, { status: 400, headers: PRIVATE_HEADERS });
    }

    await saveUserData(targetUserId, finalData);
    if (rawUser && rawUser !== targetUserId) {
      await saveUserData(rawUser, finalData);
    }
    return NextResponse.json({ success: true, _updatedAt: finalData._updatedAt }, { headers: PRIVATE_HEADERS });
  } catch (err) {
    console.error('Data Post Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500, headers: PRIVATE_HEADERS });
  }
}

export async function DELETE(request) {
  try {
    const { targetName } = await request.json();
    if (!targetName) {
      return NextResponse.json({ error: 'Missing targetName' }, { status: 400 });
    }
    
    // We can "delete" the user data by saving undefined or an empty object.
    // Setting it to undefined inside saveUserData will clear the key if we modify it to handle that.
    // But saveUserData stringifies to JSON, so setting it to undefined will remove the key from JSON.stringify.
    await saveUserData(targetName, undefined);
    
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Data Delete Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const { oldName, newName, id } = await request.json();
    if (!oldName || !newName) {
      return NextResponse.json({ error: 'Missing oldName or newName' }, { status: 400 });
    }
    
    const oldData = await getUserData(oldName);
    if (oldData) {
      await saveUserData(newName, oldData);
      await saveUserData(oldName, undefined);
    }

    // Also migrate credentials in data/credentials.json
    try {
      const creds = await getCredentials();
      const normOld = oldName.trim().normalize('NFC').toLowerCase();
      const normNew = newName.trim().normalize('NFC').toLowerCase();
      const oldKey = Object.keys(creds).find(k => k.trim().normalize('NFC').toLowerCase() === normOld);
      if (oldKey && creds[oldKey]) {
        creds[normNew] = creds[oldKey];
        if (id) creds[id] = creds[oldKey];
        if (oldKey !== id) delete creds[oldKey];
        await saveCredentials(creds);
      }
    } catch (e) {
      console.warn('Credentials rename warning:', e);
    }
    
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Data Rename Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
