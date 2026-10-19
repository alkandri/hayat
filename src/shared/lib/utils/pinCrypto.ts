const ITERATIONS = 100_000;

const toHex = (buf: ArrayBuffer) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

export async function hashPin(
  pin: string,
  saltHex?: string,
): Promise<{ hash: string; salt: string }> {
  const salt = saltHex
    ? Uint8Array.from(saltHex.match(/.{2}/g)!.map((h) => parseInt(h, 16)))
    : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS },
    key,
    256,
  );
  return { hash: toHex(bits), salt: toHex(salt.buffer) };
}

export async function verifyPin(
  candidate: string,
  storedHash: string,
  storedSalt: string,
): Promise<boolean> {
  const normCandidate = (candidate || "").trim().normalize("NFC");
  const { hash } = await hashPin(normCandidate, storedSalt);
  const verificationHash = await createVerificationHash(hash);
  return verificationHash === storedHash || hash === storedHash;
}

export async function createVerificationHash(
  hashToVerify: string,
): Promise<string> {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(hashToVerify),
  );
  return toHex(buf);
}
