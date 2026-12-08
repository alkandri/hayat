export const dynamic = 'force-dynamic';
import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { addSupportTicket, getSupportTickets, saveSupportTickets, getUsers, isPersistent } from '../../../backend/db';
import { readSession } from '../_lib/session';
import { checkRateLimit } from '../../../src/shared/lib/ratelimit';

const PRIVATE_HEADERS = { 'Cache-Control': 'private, no-store, no-cache, must-revalidate' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CATEGORIES = ['general', 'budgeting', 'investments', 'debt', 'pro', 'technical', 'billing', 'account', 'login', 'feedback', 'other'];

function clean(value, max) {
  return typeof value === 'string' ? value.trim().normalize('NFC').slice(0, max) : '';
}

function newTicketId() {
  return `HYT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

async function sendWebhook(ticket) {
  const url = process.env.SUPPORT_WEBHOOK_URL;
  if (!url) return false;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: `New Hayat support ticket ${ticket.id} from ${ticket.name} <${ticket.email}> [${ticket.category}]\n\n${ticket.message}`,
        ticket,
      }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function sendEmail(ticket) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.SUPPORT_EMAIL_TO;
  if (!apiKey || !to) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.SUPPORT_EMAIL_FROM || 'Hayat Support <onboarding@resend.dev>',
        to: to.split(',').map((s) => s.trim()).filter(Boolean),
        reply_to: ticket.email,
        subject: `[${ticket.id}] ${ticket.subject || ticket.category}`,
        text: `Ticket: ${ticket.id}\nFrom: ${ticket.name} <${ticket.email}>\nCategory: ${ticket.category}\nUser account: ${ticket.account || 'not signed in'}\nCreated: ${ticket.createdAt}\n\n${ticket.message}`,
      }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function requireAdmin(request) {
  const session = readSession(request);
  if (!session) return null;
  const users = await getUsers();
  const key = (session.name || '').trim().normalize('NFC').toLowerCase();
  const record = (session.id && users[session.id]) || users[key];
  return record && ['superadmin', 'admin', 'employee'].includes(record.role) ? record : null;
}

export async function POST(request) {
  const ip = (request.headers.get('x-forwarded-for') || 'anon').split(',')[0].trim();
  const limit = await checkRateLimit(`support:${ip}`);
  if (!limit.success) {
    return NextResponse.json({ error: 'Too many requests. Please try again shortly.' }, { status: 429, headers: PRIVATE_HEADERS });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400, headers: PRIVATE_HEADERS });
  }
  if (clean(body.website, 200)) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400, headers: PRIVATE_HEADERS });
  }

  const name = clean(body.name, 100);
  const email = clean(body.email || body.contact, 200);
  const message = clean(body.message, 5000);
  const subject = clean(body.subject, 200);
  const category = CATEGORIES.includes(body.category) ? body.category : 'general';

  const errors = {};
  if (!name) errors.name = 'required';
  if (!email || (!EMAIL_RE.test(email) && !/^\+?[0-9\s-]{7,20}$/.test(email))) errors.email = 'invalid';
  if (!message || message.length < 10) errors.message = 'too_short';
  if (Object.keys(errors).length) {
    return NextResponse.json({ error: 'Validation failed', fields: errors }, { status: 400, headers: PRIVATE_HEADERS });
  }

  const session = readSession(request);
  const ticket = {
    id: newTicketId(),
    name,
    email,
    subject,
    category,
    message,
    account: session?.id || null,
    status: 'open',
    createdAt: new Date().toISOString(),
  };

  let stored = false;
  try {
    if (isPersistent()) {
      await addSupportTicket(ticket);
      stored = true;
    }
  } catch (err) {
    console.error('Support ticket storage failed:', err?.message);
  }
  const [webhookSent, emailSent] = await Promise.all([sendWebhook(ticket), sendEmail(ticket)]);

  if (!stored && !webhookSent && !emailSent) {
    return NextResponse.json(
      { error: 'Support is temporarily unavailable. Please email support@hayatfinance.com.', code: 'SUPPORT_UNAVAILABLE' },
      { status: 503, headers: PRIVATE_HEADERS }
    );
  }

  return NextResponse.json(
    { success: true, id: ticket.id, createdAt: ticket.createdAt },
    { status: 201, headers: PRIVATE_HEADERS }
  );
}

export async function GET(request) {
  if (!(await requireAdmin(request))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: PRIVATE_HEADERS });
  }
  const tickets = await getSupportTickets();
  return NextResponse.json({ tickets }, { headers: PRIVATE_HEADERS });
}

export async function PATCH(request) {
  if (!(await requireAdmin(request))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: PRIVATE_HEADERS });
  }
  const body = await request.json().catch(() => null);
  const id = clean(body?.id, 40);
  const status = body?.status === 'open' ? 'open' : 'resolved';
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400, headers: PRIVATE_HEADERS });
  const tickets = await getSupportTickets();
  const index = tickets.findIndex((t) => t?.id === id);
  if (index === -1) return NextResponse.json({ error: 'Not found' }, { status: 404, headers: PRIVATE_HEADERS });
  tickets[index] = { ...tickets[index], status, updatedAt: new Date().toISOString() };
  await saveSupportTickets(tickets);
  return NextResponse.json({ success: true, ticket: tickets[index] }, { headers: PRIVATE_HEADERS });
}
