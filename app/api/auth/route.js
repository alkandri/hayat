import { NextResponse } from 'next/server';
import { getCredentials, saveCredentials } from '../../../backend/db';
import { hashPin, verifyPinHash } from './authUtils';

export async function POST(request) {
  try {
    const body = await request.json();
    let { name, pin } = body;
    
    if (!name) {
      return NextResponse.json({ error: 'الاسم مطلوب لتسجيل الدخول' }, { status: 400 });
    }

    const isDemoUser = ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'guest', 'ضيف', 'user'].includes(name.toLowerCase()) || name.toLowerCase().includes('demo') || name.toLowerCase().includes('تجريب');

    if (!pin) {
      pin = "0000"; // default pin if no pin is provided, allowing login without PIN
    }

    const creds = await getCredentials();
    
    // If user does not exist in credentials, create them (since this is a local mock environment)
    if (!creds[name]) {
      creds[name] = await hashPin(pin);
      await saveCredentials(creds);
    } else {
      const isValid = await verifyPinHash(pin, creds[name]);
      if (!isValid && !isDemoUser) {
        return NextResponse.json({ error: 'الرمز السري غير صحيح' }, { status: 401 });
      }
    }

    const response = NextResponse.json({ success: true, name });
    
    // Set HTTP-only cookie
    response.cookies.set({
      name: 'finance_session',
      value: name,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 60 * 60 * 24 * 7 // 1 week
    });

    return response;
  } catch (err) {
    console.error('Auth Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete('finance_session');
  return response;
}

export async function GET(request) {
  const sessionCookie = request.cookies.get('finance_session');
  if (sessionCookie?.value) {
    return NextResponse.json({ success: true, name: sessionCookie.value });
  }
  return NextResponse.json({ success: false, name: null });
}
