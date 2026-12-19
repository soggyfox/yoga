// Encrypts the members' video list with the member password so the deployed site
// only reveals the videos to someone who enters that password.
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const [input, output] = process.argv.slice(2);
const password = process.env.MEMBER_PASSWORD;
if (!input || !output) throw new Error('Usage: node encrypt-videos.mjs <videos.json> <output.json>');
if (!password) throw new Error('Set the MEMBER_PASSWORD repository secret.');

const videos = JSON.parse(readFileSync(input, 'utf8'));
if (!Array.isArray(videos)) throw new Error('videos.json must be a list of YouTube video IDs.');
const ids = videos.map((id) => String(id).trim());
for (const id of ids) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) throw new Error(`Invalid YouTube video ID: ${id}`);
}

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
const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(ids)));
const b64 = (bytes) => Buffer.from(bytes).toString('base64');
writeFileSync(output, JSON.stringify({ iterations, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(data)) }));
console.log(`Encrypted ${ids.length} videos.`);
