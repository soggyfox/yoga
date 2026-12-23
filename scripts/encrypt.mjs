// Password-based encryption that the website decrypts in the browser (PBKDF2 + AES-GCM).
import { webcrypto as crypto } from 'node:crypto';

async function deriveKey(password, salt, iterations, usage) {
  const baseKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    [usage]
  );
}

export async function encryptJson(value, password) {
  const iterations = 250000;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, iterations, 'encrypt');
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(value)));
  const b64 = (bytes) => Buffer.from(bytes).toString('base64');
  return JSON.stringify({ iterations, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(data)) });
}

// Throws if the password is wrong or the data was tampered with.
export async function decryptJson(text, password) {
  const box = JSON.parse(text);
  const bytes = (b64) => new Uint8Array(Buffer.from(b64, 'base64'));
  const key = await deriveKey(password, bytes(box.salt), box.iterations, 'decrypt');
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(box.iv) }, key, bytes(box.data));
  return JSON.parse(new TextDecoder().decode(plain));
}
