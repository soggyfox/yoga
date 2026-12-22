// Encrypts the GitHub token used by the admin page with the admin password, so only someone
// who knows that password can use the page to change the video list.
import { writeFileSync } from 'node:fs';
import { encryptJson } from './encrypt.mjs';

const [output] = process.argv.slice(2);
const { ADMIN_PASSWORD: password, ADMIN_GITHUB_TOKEN: token, GITHUB_REPOSITORY: repository, ADMIN_GITHUB_API: api } = process.env;
if (!output) throw new Error('Usage: node encrypt-admin.mjs <output.json>');

if (!password || !token) {
  console.log('Admin page not set up: add the ADMIN_PASSWORD and ADMIN_GITHUB_TOKEN repository secrets.');
} else {
  writeFileSync(output, await encryptJson({ token, repository, branch: 'master', ...(api ? { api } : {}) }, password));
  console.log('Encrypted the admin token.');
}
