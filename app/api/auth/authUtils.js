import crypto from 'crypto';

export async function hashPin(pin) {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.pbkdf2(pin, salt, 100000, 32, 'sha256', (err, derivedKey) => {
      if (err) reject(err);
      resolve(`pbkdf2:${salt}:${derivedKey.toString('hex')}`);
    });
  });
}

// Constant-time comparison of two byte strings. timingSafeEqual throws on unequal lengths, so the
// length is checked first (that only reveals the length, which the stored format already fixes).
function safeEqual(a, b) {
  if (!Buffer.isBuffer(a) || !Buffer.isBuffer(b) || a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function verifyPinHash(pin, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const candidate = String(pin ?? '');
  if (!candidate) return false;

  if (storedHash.startsWith('pbkdf2:')) {
    const [, salt, originalHash] = storedHash.split(':');
    if (!salt || !originalHash) return false;
    const derived = await new Promise((resolve, reject) => {
      crypto.pbkdf2(candidate, salt, 100000, 32, 'sha256', (err, key) => (err ? reject(err) : resolve(key)));
    });
    return safeEqual(derived, Buffer.from(originalHash, 'hex'));
  }

  // Legacy: 64-character SHA-256 hex, optionally prefixed "sha256:" (hex compare is case-insensitive).
  const cleanSha = storedHash.startsWith('sha256:') ? storedHash.slice(7) : storedHash;
  if (/^[0-9a-fA-F]{64}$/.test(cleanSha)) {
    const computed = crypto.createHash('sha256').update(candidate).digest();
    return safeEqual(computed, Buffer.from(cleanSha, 'hex'));
  }

  // Legacy plaintext, kept so accounts created before hashing do not lock out.
  return safeEqual(Buffer.from(candidate, 'utf8'), Buffer.from(storedHash, 'utf8'));
}
