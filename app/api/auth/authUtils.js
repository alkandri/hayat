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

export async function verifyPinHash(pin, storedHash) {
  return new Promise((resolve, reject) => {
    if (!storedHash) {
      resolve(false);
      return;
    }
    if (storedHash.startsWith('pbkdf2:')) {
      const parts = storedHash.split(':');
      const salt = parts[1];
      const originalHash = parts[2];

      crypto.pbkdf2(pin, salt, 100000, 32, 'sha256', (err, derivedKey) => {
        if (err) reject(err);
        resolve(derivedKey.toString('hex') === originalHash);
      });
      return;
    }

    // Support standard 64-character SHA-256 hex string or sha256: prefix
    const cleanSha = storedHash.startsWith('sha256:') ? storedHash.slice(7) : storedHash;
    if (cleanSha.length === 64 && /^[0-9a-fA-F]{64}$/.test(cleanSha)) {
      const computed = crypto.createHash('sha256').update(pin).digest('hex');
      resolve(computed.toLowerCase() === cleanSha.toLowerCase());
      return;
    }

    // Legacy plaintext fallback
    resolve(storedHash === pin);
  });
}
