// Password-based encryption that the website decrypts in the browser (PBKDF2 + AES-GCM).
import { webcrypto as crypto } from 'node:crypto';

export async function encryptJson(value, password) {
  const iterations = 250000;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const baseKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(value)));
  const b64 = (bytes) => Buffer.from(bytes).toString('base64');
  return JSON.stringify({ iterations, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(data)) });
}
