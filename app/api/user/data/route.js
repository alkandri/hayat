export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getUserData, saveUserData, getCredentials, saveCredentials, getUsers } from '../../../../backend/db';

export async function GET(request) {
  const sessionCookie = request.cookies?.get ? request.cookies.get('finance_session') : null;
  if (!sessionCookie) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    let rawUser = sessionCookie.value;
    try { rawUser = decodeURIComponent(rawUser); } catch(e){}
    const requestedId = request.headers.get('x-user-id') || rawUser;

    // Cross-Account Isolation Enforcement:
    // Session user must own the requested data or be an administrator
    const users = await getUsers();
    const normSession = (rawUser || '').trim().normalize('NFC').toLowerCase();
    const sessionUser = users[normSession] || Object.values(users).find(u => (u?.name || '').trim().normalize('NFC').toLowerCase() === normSession);
    const isAdmin = sessionUser?.role === 'superadmin' || sessionUser?.role === 'admin';

    const normReq = (requestedId || '').trim().normalize('NFC').toLowerCase();
    const isOwner = (normReq === normSession) || (sessionUser?.id && sessionUser.id.toLowerCase() === normReq);

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: 'Forbidden: Cross-account data access denied' }, { status: 403 });
    }

    let userData = await getUserData(requestedId);
    if (!userData && sessionUser?.name) {
      userData = await getUserData(sessionUser.name);
    }
    if (!userData && sessionUser?.id) {
      userData = await getUserData(sessionUser.id);
    }

    if (!userData) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json(userData);
  } catch (err) {
    console.error('Data Get Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request) {
  const sessionCookie = request.cookies?.get ? request.cookies.get('finance_session') : null;
  if (!sessionCookie) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    let rawUser = sessionCookie.value;
    try { rawUser = decodeURIComponent(rawUser); } catch(e){}
    const targetUserId = request.headers.get('x-user-id') || rawUser;
    
    // Cross-Account Isolation Enforcement:
    const users = await getUsers();
    const normSession = (rawUser || '').trim().normalize('NFC').toLowerCase();
    const sessionUser = users[normSession] || Object.values(users).find(u => (u?.name || '').trim().normalize('NFC').toLowerCase() === normSession);
    const isAdmin = sessionUser?.role === 'superadmin' || sessionUser?.role === 'admin';

    const normTarget = (targetUserId || '').trim().normalize('NFC').toLowerCase();
    const isOwner = (normTarget === normSession) || (sessionUser?.id && sessionUser.id.toLowerCase() === normTarget);

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: 'Forbidden: Cross-account data modification denied' }, { status: 403 });
    }

    const newData = await request.json();
    
    // Server-side validation
    if (typeof newData !== 'object' || newData === null) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }
    
    if (newData.name && newData.name !== targetUserId && newData.name !== rawUser) {
      return NextResponse.json({ error: 'Cannot modify username' }, { status: 400 });
    }

    await saveUserData(targetUserId, newData);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Data Post Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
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
