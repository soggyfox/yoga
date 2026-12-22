import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from './index.js';

const origin = 'https://www.sohamyogatherapies.com';
const env = {
  ADMIN_PASSWORD: 'correct horse battery staple',
  GITHUB_TOKEN: 'test-token',
  GITHUB_OWNER: 'soggyfox',
  GITHUB_REPOSITORY: 'yoga',
  GITHUB_BRANCH: 'master',
  ALLOWED_ORIGIN: origin,
  ADMIN_RATE_LIMITER: { limit: async () => ({ success: true }) },
};

function request(path, { method = 'GET', password = env.ADMIN_PASSWORD, body } = {}) {
  return new Request(`https://admin.example.workers.dev${path}`, {
    method,
    headers: {
      Origin: origin,
      ...(password ? { Authorization: `Bearer ${password}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

function withFetch(t, handler) {
  const original = globalThis.fetch;
  globalThis.fetch = handler;
  t.after(() => { globalThis.fetch = original; });
}

test('reads the protected video list from GitHub', async (t) => {
  withFetch(t, async (url, options) => {
    assert.match(String(url), /contents\/public_html\/videos\.json\?ref=master$/);
    assert.equal(options.headers.Authorization, 'Bearer test-token');
    return Response.json({
      content: Buffer.from(JSON.stringify(['aaaaaaaaaaa'])).toString('base64'),
      sha: 'file-sha',
    });
  });

  const response = await worker.fetch(request('/api/videos'), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { videos: ['aaaaaaaaaaa'] });
});

test('adds a YouTube URL to GitHub and returns the new list', async (t) => {
  let saved;
  withFetch(t, async (url, options) => {
    if (options.method === 'PUT') {
      assert.match(String(url), /contents\/public_html\/videos\.json$/);
      const body = JSON.parse(options.body);
      assert.equal(body.sha, 'file-sha');
      saved = JSON.parse(Buffer.from(body.content, 'base64').toString('utf8'));
      return Response.json({ content: {} });
    }
    return Response.json({
      content: Buffer.from(JSON.stringify(['aaaaaaaaaaa'])).toString('base64'),
      sha: 'file-sha',
    });
  });

  const response = await worker.fetch(request('/api/videos', {
    method: 'POST',
    body: { operation: 'add', video: 'https://youtu.be/AbC123_-xyz?t=10' },
  }), env);
  assert.equal(response.status, 200);
  assert.deepEqual(saved, ['aaaaaaaaaaa', 'AbC123_-xyz']);
  assert.deepEqual(await response.json(), { videos: saved, deployment: 'started' });
});

test('removes a video and preserves the remaining list', async (t) => {
  let saved;
  withFetch(t, async (_url, options) => {
    if (options.method === 'PUT') {
      const body = JSON.parse(options.body);
      saved = JSON.parse(Buffer.from(body.content, 'base64').toString('utf8'));
      return Response.json({ content: {} });
    }
    return Response.json({
      content: Buffer.from(JSON.stringify(['aaaaaaaaaaa', 'bbbbbbbbbbb'])).toString('base64'),
      sha: 'file-sha',
    });
  });

  const response = await worker.fetch(request('/api/videos', {
    method: 'POST',
    body: { operation: 'remove', video: 'https://www.youtube.com/watch?v=aaaaaaaaaaa' },
  }), env);
  assert.equal(response.status, 200);
  assert.deepEqual(saved, ['bbbbbbbbbbb']);
});

test('edits a video in place and commits the replacement for publishing', async (t) => {
  let saved;
  withFetch(t, async (_url, options) => {
    if (options.method === 'PUT') {
      const body = JSON.parse(options.body);
      assert.equal(body.sha, 'file-sha');
      assert.equal(body.branch, 'master');
      saved = JSON.parse(Buffer.from(body.content, 'base64').toString('utf8'));
      return Response.json({});
    }
    return Response.json({
      content: Buffer.from(JSON.stringify(['aaaaaaaaaaa', 'bbbbbbbbbbb', 'ccccccccccc'])).toString('base64'),
      sha: 'file-sha',
    });
  });

  const response = await worker.fetch(request('/api/videos', {
    method: 'POST',
    body: { operation: 'edit', original: 'bbbbbbbbbbb', video: 'https://youtu.be/AbC123_-xyz' },
  }), env);
  assert.equal(response.status, 200);
  assert.deepEqual(saved, ['aaaaaaaaaaa', 'AbC123_-xyz', 'ccccccccccc']);
  assert.deepEqual(await response.json(), { videos: saved, deployment: 'started' });
});

test('moves a video to a new position and rejects invalid moves', async (t) => {
  let saved;
  withFetch(t, async (_url, options) => {
    if (options.method === 'PUT') {
      saved = JSON.parse(Buffer.from(JSON.parse(options.body).content, 'base64').toString('utf8'));
      return Response.json({});
    }
    return Response.json({
      content: Buffer.from(JSON.stringify(['aaaaaaaaaaa', 'bbbbbbbbbbb', 'ccccccccccc'])).toString('base64'),
      sha: 'file-sha',
    });
  });

  const moved = await worker.fetch(request('/api/videos', {
    method: 'POST',
    body: { operation: 'move', video: 'ccccccccccc', position: 0 },
  }), env);
  assert.equal(moved.status, 200);
  assert.deepEqual(saved, ['ccccccccccc', 'aaaaaaaaaaa', 'bbbbbbbbbbb']);

  saved = undefined;
  for (const [video, position, status] of [['aaaaaaaaaaa', 3, 400], ['aaaaaaaaaaa', '1', 400], ['AbC123_-xyz', 0, 404]]) {
    const response = await worker.fetch(request('/api/videos', {
      method: 'POST',
      body: { operation: 'move', video, position },
    }), env);
    assert.equal(response.status, status);
  }
  assert.equal(saved, undefined);
});

test('rejects duplicate, stale and unchanged edits without saving', async (t) => {
  let writes = 0;
  withFetch(t, async (_url, options) => {
    if (options.method === 'PUT') writes += 1;
    return Response.json({
      content: Buffer.from(JSON.stringify(['aaaaaaaaaaa', 'bbbbbbbbbbb'])).toString('base64'),
      sha: 'file-sha',
    });
  });

  for (const [original, video, status] of [
    ['aaaaaaaaaaa', 'bbbbbbbbbbb', 409],
    ['ccccccccccc', 'AbC123_-xyz', 404],
    ['aaaaaaaaaaa', 'aaaaaaaaaaa', 400],
    [undefined, 'AbC123_-xyz', 400],
  ]) {
    const response = await worker.fetch(request('/api/videos', {
      method: 'POST',
      body: { operation: 'edit', original, video },
    }), env);
    assert.equal(response.status, status);
  }
  assert.equal(writes, 0);
});

test('rejects invalid URLs and duplicate videos without writing to GitHub', async (t) => {
  let writeAttempted = false;
  withFetch(t, async (_url, options) => {
    if (options.method === 'PUT') writeAttempted = true;
    return Response.json({
      content: Buffer.from(JSON.stringify(['aaaaaaaaaaa'])).toString('base64'),
      sha: 'file-sha',
    });
  });

  const invalid = await worker.fetch(request('/api/videos', {
    method: 'POST',
    body: { operation: 'add', video: 'https://youtube.com.example/watch?v=AbC123_-xyz' },
  }), env);
  assert.equal(invalid.status, 400);

  const duplicate = await worker.fetch(request('/api/videos', {
    method: 'POST',
    body: { operation: 'add', video: 'aaaaaaaaaaa' },
  }), env);
  assert.equal(duplicate.status, 409);
  assert.equal(writeAttempted, false);
});

test('rejects malformed video update requests', async () => {
  const response = await worker.fetch(new Request('https://admin.example.workers.dev/api/videos', {
    method: 'POST',
    headers: {
      Origin: origin,
      Authorization: `Bearer ${env.ADMIN_PASSWORD}`,
      'Content-Type': 'application/json',
    },
    body: '{',
  }), env);
  assert.equal(response.status, 400);
});

test('requires the password and approved website origin', async () => {
  const deniedPassword = await worker.fetch(request('/api/videos', { password: 'wrong' }), env);
  assert.equal(deniedPassword.status, 401);

  const deniedOrigin = await worker.fetch(new Request('https://admin.example.workers.dev/api/videos', {
    headers: { Origin: 'https://attacker.example', Authorization: `Bearer ${env.ADMIN_PASSWORD}` },
  }), env);
  assert.equal(deniedOrigin.status, 403);
});

test('starts a republish workflow', async (t) => {
  withFetch(t, async (url, options) => {
    assert.match(String(url), /actions\/workflows\/pages\.yml\/dispatches$/);
    assert.deepEqual(JSON.parse(options.body), {
      ref: 'master',
      inputs: { operation: 'republish' },
    });
    return new Response(null, { status: 204 });
  });

  const response = await worker.fetch(request('/api/republish', { method: 'POST' }), env);
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), { deployment: 'started' });
});

test('rate limits requests by client IP', async () => {
  let rateLimitKey;
  const limitedEnv = {
    ...env,
    ADMIN_RATE_LIMITER: {
      limit: async ({ key }) => {
        rateLimitKey = key;
        return { success: false };
      },
    },
  };
  const limitedRequest = new Request('https://admin.example.workers.dev/api/videos', {
    headers: {
      Origin: origin,
      Authorization: `Bearer ${env.ADMIN_PASSWORD}`,
      'CF-Connecting-IP': '192.0.2.10',
    },
  });
  const response = await worker.fetch(limitedRequest, limitedEnv);
  assert.equal(response.status, 429);
  assert.equal(rateLimitKey, '192.0.2.10');
});
