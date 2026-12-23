// Encrypts the members' video list with the member password so the deployed site
// only reveals the videos to someone who enters that password.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { encryptJson } from './encrypt.mjs';
import { resolveMemberPassword } from './member-password.mjs';

const [input, output, passwordFile] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: node encrypt-videos.mjs <videos.json> <output.json> [member-password.enc.json]');

const { password, source, warning } = await resolveMemberPassword({
  encrypted: passwordFile && existsSync(passwordFile) ? readFileSync(passwordFile, 'utf8') : null,
  adminPassword: process.env.ADMIN_PASSWORD,
  fallback: process.env.MEMBER_PASSWORD,
});
if (warning) console.log(process.env.GITHUB_ACTIONS ? `::warning::${warning}` : `Warning: ${warning}`);

const videos = JSON.parse(readFileSync(input, 'utf8'));
if (!Array.isArray(videos)) throw new Error('videos.json must be a list of YouTube video IDs.');
const ids = videos.map((id) => String(id).trim());
for (const id of ids) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) throw new Error(`Invalid YouTube video ID: ${id}`);
}

writeFileSync(output, await encryptJson(ids, password));
console.log(`Encrypted ${ids.length} videos with the member password from the ${source}.`);
