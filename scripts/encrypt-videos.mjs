// Encrypts the members' video list with the member password so the deployed site
// only reveals the videos to someone who enters that password.
import { readFileSync, writeFileSync } from 'node:fs';
import { encryptJson } from './encrypt.mjs';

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

writeFileSync(output, await encryptJson(ids, password));
console.log(`Encrypted ${ids.length} videos.`);
