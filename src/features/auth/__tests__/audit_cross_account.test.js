import { it, expect, beforeAll } from 'vitest';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { NextRequest } from 'next/server';

const tmpDir = path.join(os.tmpdir(), `hayat-xacct-${Date.now()}`);
let authPOST, dataGET, dataPOST;

beforeAll(async () => {
  process.env.HAYAT_DATA_DIR = tmpDir;
  await fs.mkdir(tmpDir, { recursive: true });
  ({ POST: authPOST } = await import('../../../../app/api/auth/route.js'));
  ({ GET: dataGET, POST: dataPOST } = await import('../../../../app/api/user/data/route.js'));
});

async function register(name) {
  const res = await authPOST(
    new NextRequest('http://localhost/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email: `${name.replace(/\W+/g, '.')}@example.com`, pin: '4829', isRegister: true }),
    })
  );
  const body = await res.json();
  const cookie = res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  return { id: body.id, name: body.name, cookie };
}

it('user A cannot read or overwrite user B data', async () => {
  const alice = await register('Alice Secret');
  const bob = await register('Bob Secret');

  const readAttempt = await dataGET(
    new NextRequest('http://localhost/api/user/data', { method: 'GET', headers: { cookie: alice.cookie, 'x-user-id': bob.id } })
  );
  console.log('A reads B payload:', readAttempt.status, JSON.stringify(await readAttempt.json().catch(() => ({}))));

  const writeAttempt = await dataPOST(
    new NextRequest('http://localhost/api/user/data', {
      method: 'POST',
      headers: { cookie: alice.cookie, 'x-user-id': bob.id, 'Content-Type': 'application/json' },
      body: JSON.stringify({ sections: { incomeStatement: { income: { salary: 999999 } } } }),
    })
  );
  console.log('A overwrites B payload:', writeAttempt.status, JSON.stringify(await writeAttempt.json().catch(() => ({}))));

  expect(readAttempt.status).toBe(403);
  expect(writeAttempt.status).toBe(403);
});
