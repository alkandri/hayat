import { describe, it, expect, vi, afterEach } from 'vitest';
import crypto from 'crypto';
import { hashPin, verifyPinHash } from '../../../../app/api/auth/authUtils.js';

// Round 6: every stored-format branch compares in constant time; the plaintext fallback stays so
// pre-hash accounts can still sign in.
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

afterEach(() => vi.restoreAllMocks());

describe('verifyPinHash', () => {
  it('PBKDF2: right PIN true, wrong PIN false', async () => {
    const h = await hashPin('4829');
    expect(await verifyPinHash('4829', h)).toBe(true);
    expect(await verifyPinHash('4830', h)).toBe(false);
  });

  it('legacy SHA-256, bare or prefixed, either case', async () => {
    expect(await verifyPinHash('5150', sha('5150'))).toBe(true);
    expect(await verifyPinHash('5150', `sha256:${sha('5150').toUpperCase()}`)).toBe(true);
    expect(await verifyPinHash('5151', sha('5150'))).toBe(false);
  });

  it('legacy plaintext still works, and only for the exact PIN', async () => {
    expect(await verifyPinHash('1234', '1234')).toBe(true);
    expect(await verifyPinHash('9999', '1234')).toBe(false);
    expect(await verifyPinHash('12345', '1234')).toBe(false);
  });

  it('empty or missing input is never a match', async () => {
    expect(await verifyPinHash('', '')).toBe(false);
    expect(await verifyPinHash('', '1234')).toBe(false);
    expect(await verifyPinHash(undefined, '1234')).toBe(false);
    expect(await verifyPinHash('1234', '')).toBe(false);
    expect(await verifyPinHash('1234', null)).toBe(false);
  });

  it('malformed PBKDF2 records are rejected, not thrown', async () => {
    expect(await verifyPinHash('1234', 'pbkdf2:')).toBe(false);
    expect(await verifyPinHash('1234', 'pbkdf2:abcd')).toBe(false);
    expect(await verifyPinHash('1234', 'pbkdf2:abcd:zz')).toBe(false);
  });

  it('every branch goes through crypto.timingSafeEqual', async () => {
    const spy = vi.spyOn(crypto, 'timingSafeEqual');
    await verifyPinHash('4829', await hashPin('4829'));
    await verifyPinHash('5150', sha('5150'));
    await verifyPinHash('1234', '1234');
    expect(spy).toHaveBeenCalledTimes(3);
  });
});
