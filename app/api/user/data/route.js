import { NextResponse } from 'next/server';
import { getUserData, saveUserData } from '../../../../backend/db';

export async function GET(request) {
  const sessionCookie = request.cookies.get('finance_session');
  if (!sessionCookie) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const username = sessionCookie.value;
    const userData = await getUserData(username);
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
  const sessionCookie = request.cookies.get('finance_session');
  if (!sessionCookie) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const username = sessionCookie.value;
    const newData = await request.json();
    
    // Server-side validation
    if (typeof newData !== 'object' || newData === null) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }
    
    if (newData.name && newData.name !== username) {
      return NextResponse.json({ error: 'Cannot modify username' }, { status: 400 });
    }

    await saveUserData(username, newData);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Data Post Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
