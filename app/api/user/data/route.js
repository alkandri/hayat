export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getUserData, saveUserData, getCredentials, saveCredentials, getUsers } from '../../../../backend/db';

const PRIVATE_HEADERS = { 'Cache-Control': 'private, no-store, no-cache, must-revalidate' };
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isDemoIdentity(val) {
  if (!val || typeof val !== 'string') return false;
  const v = val.trim().normalize('NFC').toLowerCase();
  return (
    ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'guest', 'ضيف', 'user', 'demo-user'].includes(v) ||
    v.startsWith('demo-') ||
    v.includes('demo') ||
    v.includes('تجريب')
  );
}

function resolveOwnership({ users, normSession, normSessionId, sessionUser, normReq }) {
  const claimedUser = users[normReq];
  const claimedOwnerName = (claimedUser?.name || '').trim().normalize('NFC').toLowerCase();
  const isClaimedByAnotherUser = Boolean(
    claimedUser &&
    claimedOwnerName &&
    claimedOwnerName !== normSession &&
    !(isDemoIdentity(claimedOwnerName) && isDemoIdentity(normSession))
  );
  // Q1 Cross-Account Isolation Guard:
  // If the active session already has a canonical ID (cookie or user record) that differs from
  // the requested ID, NEVER treat a mismatched UUID as an "unclaimed client ID" belonging to this session.
  const sessionHasDifferentId = Boolean(
    (normSessionId && normReq !== normSessionId && normReq !== normSession) ||
    (sessionUser?.id && sessionUser.id.toLowerCase() !== normReq && normReq !== normSession)
  );
  const isUnclaimedClientId =
    !isClaimedByAnotherUser &&
    !sessionHasDifferentId &&
    (UUID_RE.test(normReq) || (isDemoIdentity(normSession) && isDemoIdentity(normReq)));

  return (
    normReq === normSession ||
    Boolean(normSessionId && normReq === normSessionId) ||
    Boolean(sessionUser?.id && sessionUser.id.toLowerCase() === normReq) ||
    isUnclaimedClientId
  );
}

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
    const isOwner = resolveOwnership({ users, normSession, normSessionId, sessionUser, normReq });

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: 'Forbidden: Cross-account data access denied' }, { status: 403, headers: PRIVATE_HEADERS });
    }

    let userData = await getUserData(requestedId);
    if (!userData && rawUser) {
      userData = await getUserData(rawUser);
    }
    if (!userData && rawSessionId) {
      userData = await getUserData(rawSessionId);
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
    const isOwner = resolveOwnership({ users, normSession, normSessionId, sessionUser, normReq: normTarget });

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: 'Forbidden: Cross-account data modification denied' }, { status: 403, headers: PRIVATE_HEADERS });
    }

    const incoming = await request.json();
    
    // Server-side validation
    if (typeof incoming !== 'object' || incoming === null) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400, headers: PRIVATE_HEADERS });
    }

    let finalData = incoming;
    if (incoming._delta && incoming.sections && typeof incoming.sections === 'object') {
      const existing = (await getUserData(targetUserId)) || (rawUser ? await getUserData(rawUser) : null) || (rawSessionId ? await getUserData(rawSessionId) : null) || {};
      finalData = {
        ...existing,
        ...incoming.sections,
        _updatedAt: incoming._updatedAt || Date.now(),
      };
    } else if (incoming._delta && incoming.section) {
      const existing = (await getUserData(targetUserId)) || (rawUser ? await getUserData(rawUser) : null) || (rawSessionId ? await getUserData(rawSessionId) : null) || {};
      finalData = {
        ...existing,
        [incoming.section]: incoming.data,
        _updatedAt: incoming._updatedAt || Date.now(),
      };
    } else if (!finalData._updatedAt) {
      finalData = { ...finalData, _updatedAt: Date.now() };
    }
    
    if (finalData.name) {
      const normPayloadName = String(finalData.name).trim().normalize('NFC').toLowerCase();
      const normSessionUserName = (sessionUser?.name || '').trim().normalize('NFC').toLowerCase();
      if (
        normPayloadName !== normTarget &&
        normPayloadName !== normSession &&
        (!normSessionUserName || normPayloadName !== normSessionUserName)
      ) {
        return NextResponse.json({ error: 'Cannot modify username' }, { status: 400, headers: PRIVATE_HEADERS });
      }
    }

    await saveUserData(targetUserId, finalData);
    if (rawUser && rawUser !== targetUserId) {
      await saveUserData(rawUser, finalData);
    }
    if (rawSessionId && rawSessionId !== targetUserId && rawSessionId !== rawUser) {
      await saveUserData(rawSessionId, finalData);
    }
    return NextResponse.json({ success: true, _updatedAt: finalData._updatedAt }, { headers: PRIVATE_HEADERS });
  } catch (err) {
    console.error('Data Post Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500, headers: PRIVATE_HEADERS });
  }
}

export async function DELETE(request) {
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

    const { targetName } = await request.json();
    if (!targetName) {
      return NextResponse.json({ error: 'Missing targetName' }, { status: 400, headers: PRIVATE_HEADERS });
    }

    const users = await getUsers();
    const normSession = (rawUser || '').trim().normalize('NFC').toLowerCase();
    const normSessionId = (rawSessionId || '').trim().toLowerCase();
    const sessionUser = users[normSession] || (normSessionId ? users[normSessionId] : null) || Object.values(users).find(u => (u?.name || '').trim().normalize('NFC').toLowerCase() === normSession);
    const isAdmin = sessionUser?.role === 'superadmin' || sessionUser?.role === 'admin';
    const normTarget = String(targetName).trim().normalize('NFC').toLowerCase();
    const isOwner = resolveOwnership({ users, normSession, normSessionId, sessionUser, normReq: normTarget });

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: 'Forbidden: Cross-account deletion denied' }, { status: 403, headers: PRIVATE_HEADERS });
    }
    
    await saveUserData(targetName, undefined);
    
    return NextResponse.json({ success: true }, { headers: PRIVATE_HEADERS });
  } catch (err) {
    console.error('Data Delete Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500, headers: PRIVATE_HEADERS });
  }
}

export async function PUT(request) {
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

    const { oldName, newName, id } = await request.json();
    if (!oldName || !newName) {
      return NextResponse.json({ error: 'Missing oldName or newName' }, { status: 400, headers: PRIVATE_HEADERS });
    }

    const users = await getUsers();
    const normSession = (rawUser || '').trim().normalize('NFC').toLowerCase();
    const normSessionId = (rawSessionId || '').trim().toLowerCase();
    const sessionUser = users[normSession] || (normSessionId ? users[normSessionId] : null) || Object.values(users).find(u => (u?.name || '').trim().normalize('NFC').toLowerCase() === normSession);
    const isAdmin = sessionUser?.role === 'superadmin' || sessionUser?.role === 'admin';
    const normOldReq = String(oldName).trim().normalize('NFC').toLowerCase();
    const isOwner = resolveOwnership({ users, normSession, normSessionId, sessionUser, normReq: normOldReq });

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: 'Forbidden: Cross-account rename denied' }, { status: 403, headers: PRIVATE_HEADERS });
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
    
    return NextResponse.json({ success: true }, { headers: PRIVATE_HEADERS });
  } catch (err) {
    console.error('Data Rename Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500, headers: PRIVATE_HEADERS });
  }
}
