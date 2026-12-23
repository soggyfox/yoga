// Chooses the member password used to encrypt the video list. Admins set it from the admin page, which commits
// it to public_html/member-password.enc.json encrypted with the admin password; otherwise the MEMBER_PASSWORD
// repository secret is used.
import { decryptJson } from './encrypt.mjs';

export async function resolveMemberPassword({ encrypted, adminPassword, fallback }) {
  if (encrypted) {
    if (adminPassword) {
      try {
        const { password } = await decryptJson(encrypted, adminPassword);
        if (typeof password === 'string' && password) return { password, source: 'admin page' };
      } catch {
        // Falls through: the admin password has changed since the member password was set.
      }
    }
    if (!fallback) throw new Error('Could not decrypt the member password set on the admin page with the admin password, and no MEMBER_PASSWORD secret is set.');
    return {
      password: fallback,
      source: 'MEMBER_PASSWORD secret',
      warning: 'The member password set on the admin page could not be decrypted with the current admin password, so the MEMBER_PASSWORD secret was used. Set the member password again on the admin page.',
    };
  }
  if (!fallback) throw new Error('Set the MEMBER_PASSWORD repository secret, or set a member password on the admin page.');
  return { password: fallback, source: 'MEMBER_PASSWORD secret' };
}
