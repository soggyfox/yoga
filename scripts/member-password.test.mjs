import assert from 'node:assert/strict';
import { test } from 'node:test';
import { encryptJson } from './encrypt.mjs';
import { resolveMemberPassword } from './member-password.mjs';

test('uses the member password set on the admin page', async () => {
  const encrypted = await encryptJson({ password: 'new-member-pw' }, 'admin-pw');
  const result = await resolveMemberPassword({ encrypted, adminPassword: 'admin-pw', fallback: 'old-secret' });
  assert.equal(result.password, 'new-member-pw');
  assert.equal(result.warning, undefined);
});

test('falls back to the MEMBER_PASSWORD secret with a warning when the admin password has changed', async () => {
  const encrypted = await encryptJson({ password: 'new-member-pw' }, 'old-admin-pw');
  const result = await resolveMemberPassword({ encrypted, adminPassword: 'admin-pw', fallback: 'old-secret' });
  assert.equal(result.password, 'old-secret');
  assert.match(result.warning, /Set the member password again/);
  await assert.rejects(resolveMemberPassword({ encrypted, adminPassword: 'admin-pw' }), /Could not decrypt/);
});

test('uses the MEMBER_PASSWORD secret when no password was set on the admin page', async () => {
  assert.equal((await resolveMemberPassword({ encrypted: null, adminPassword: 'admin-pw', fallback: 'secret' })).password, 'secret');
  await assert.rejects(resolveMemberPassword({ encrypted: null }), /MEMBER_PASSWORD/);
});
