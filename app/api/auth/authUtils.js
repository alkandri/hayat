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
    if (!storedHash || !storedHash.startsWith('pbkdf2:')) {
      resolve(false);
      return;
    }
    const parts = storedHash.split(':');
    const salt = parts[1];
    const originalHash = parts[2];

    crypto.pbkdf2(pin, salt, 100000, 32, 'sha256', (err, derivedKey) => {
      if (err) reject(err);
      resolve(derivedKey.toString('hex') === originalHash);
    });
  });
}
