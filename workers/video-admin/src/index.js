const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const GITHUB_API = 'https://api.github.com';
const GITHUB_API_VERSION = '2022-11-28';

export class ClientError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function jsonResponse(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Vary': 'Origin',
    },
  });
}

function base64ToUtf8(value) {
  const bytes = Uint8Array.from(atob(value.replace(/\s/g, '')), (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function utf8ToBase64(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

async function equalSecret(candidate, expected) {
  const encoder = new TextEncoder();
  const [candidateHash, expectedHash] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(candidate)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  const left = new Uint8Array(candidateHash);
  const right = new Uint8Array(expectedHash);
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) difference |= left[index] ^ right[index];
  return difference === 0;
}

export function parseVideoId(input) {
  const value = input.trim();
  if (VIDEO_ID_PATTERN.test(value)) return value;
  if (!URL.canParse(value)) throw new ClientError('Enter a YouTube video URL or an 11-character video ID.');

  const url = new URL(value);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new ClientError('Enter a YouTube video URL or an 11-character video ID.');
  }

  let id;
  if (url.hostname === 'youtu.be') {
    id = /^\/([^/]+)\/?$/.exec(url.pathname)?.[1];
  } else if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)) {
    id = url.pathname === '/watch'
      ? url.searchParams.get('v')
      : /^\/(?:shorts|live)\/([^/]+)\/?$/.exec(url.pathname)?.[1];
  }
  if (!id || !VIDEO_ID_PATTERN.test(id)) {
    throw new ClientError('Enter a YouTube video URL or an 11-character video ID.');
  }
  return id;
}

// Shared with the local dev server so both apply identical add/edit/remove/move rules.
export function updateVideoList(videos, body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)
    || !['add', 'edit', 'remove', 'move'].includes(body.operation) || typeof body.video !== 'string') {
    throw new ClientError('Choose add, edit, remove or move and provide a YouTube URL or video ID.');
  }

  const videoId = parseVideoId(body.video);
  const { operation, original, position } = body;
  if (operation === 'move') {
    const from = videos.indexOf(videoId);
    if (from === -1) throw new ClientError('That video is not on the list.', 404);
    if (!Number.isInteger(position) || position < 0 || position >= videos.length) {
      throw new ClientError('Choose a position within the list.');
    }
    const moved = videos.filter((id) => id !== videoId);
    moved.splice(position, 0, videoId);
    return moved;
  }
  if (operation === 'edit' && (typeof original !== 'string' || !VIDEO_ID_PATTERN.test(original))) {
    throw new ClientError('Choose an existing video to edit.');
  }
  const target = operation === 'edit' ? original : videoId;
  if (operation !== 'add' && !videos.includes(target)) {
    throw new ClientError('That video is not on the list.', 404);
  }
  if (operation === 'edit' && target === videoId) {
    throw new ClientError('Enter a different video URL or ID to replace this video.');
  }
  if (operation !== 'remove' && videos.includes(videoId)) {
    throw new ClientError('That video is already on the list.', 409);
  }

  if (operation === 'add') return [...videos, videoId];
  if (operation === 'edit') return videos.map((id) => id === target ? videoId : id);
  return videos.filter((id) => id !== target);
}

function githubHeaders(env) {
  return {
    'Accept': 'application/vnd.github+json',
    'Authorization': `Bearer ${env.GITHUB_TOKEN}`,
    'X-GitHub-Api-Version': GITHUB_API_VERSION,
    'User-Agent': 'syt-video-admin',
  };
}

function githubFileUrl(env) {
  const path = `repos/${env.GITHUB_OWNER}/${env.GITHUB_REPOSITORY}/contents/public_html/videos.json`;
  return `${GITHUB_API}/${path}?ref=${encodeURIComponent(env.GITHUB_BRANCH)}`;
}

async function readVideos(env) {
  const response = await fetch(githubFileUrl(env), { headers: githubHeaders(env) });
  if (!response.ok) throw new Error(`Could not read the video list from GitHub (HTTP ${response.status}).`);

  const file = await response.json();
  const videos = JSON.parse(base64ToUtf8(file.content));
  if (!Array.isArray(videos) || !videos.every((id) => typeof id === 'string' && VIDEO_ID_PATTERN.test(id))) {
    throw new Error('The saved video list has an invalid format.');
  }
  return { videos, sha: file.sha };
}

async function saveVideos(env, videos, sha, operation) {
  const response = await fetch(githubFileUrl(env).split('?')[0], {
    method: 'PUT',
    headers: { ...githubHeaders(env), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: `${operation[0].toUpperCase()}${operation.slice(1)} members video`,
      content: utf8ToBase64(`${JSON.stringify(videos, null, 4)}\n`),
      sha,
      branch: env.GITHUB_BRANCH,
    }),
  });
  if (!response.ok) {
    if (response.status === 409 || response.status === 422) {
      throw new Error('The video list changed at the same time. Refresh the list and try again.');
    }
    throw new Error(`GitHub could not save the video list (HTTP ${response.status}).`);
  }
}

async function republish(env) {
  const url = `${GITHUB_API}/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPOSITORY}/actions/workflows/pages.yml/dispatches`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { ...githubHeaders(env), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ref: env.GITHUB_BRANCH,
      inputs: { operation: 'republish' },
    }),
  });
  if (!response.ok) throw new Error(`GitHub could not start a Pages deployment (HTTP ${response.status}).`);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    if (!origin || origin !== env.ALLOWED_ORIGIN) {
      return new Response('Forbidden', { status: 403 });
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Authorization, Content-Type',
          'Access-Control-Max-Age': '86400',
          'Vary': 'Origin',
        },
      });
    }

    const url = new URL(request.url);
    if (!['/api/videos', '/api/republish'].includes(url.pathname)) {
      return jsonResponse({ error: 'Not found.' }, 404, origin);
    }
    if (!['GET', 'POST'].includes(request.method)) {
      return jsonResponse({ error: 'Method not allowed.' }, 405, origin);
    }

    const rateLimit = await env.ADMIN_RATE_LIMITER.limit({
      key: request.headers.get('CF-Connecting-IP') || 'unknown',
    });
    if (!rateLimit.success) {
      return jsonResponse({ error: 'Too many requests. Wait a minute and try again.' }, 429, origin);
    }

    const password = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? '';
    if (!env.ADMIN_PASSWORD || !env.GITHUB_TOKEN || !await equalSecret(password, env.ADMIN_PASSWORD)) {
      return jsonResponse({ error: 'Incorrect admin password.' }, 401, origin);
    }

    try {
      if (url.pathname === '/api/videos' && request.method === 'GET') {
        const { videos } = await readVideos(env);
        return jsonResponse({ videos }, 200, origin);
      }

      if (url.pathname === '/api/videos' && request.method === 'POST') {
        let body;
        try {
          body = await request.json();
        } catch {
          return jsonResponse({ error: 'Request body must be valid JSON.' }, 400, origin);
        }
        const { videos, sha } = await readVideos(env);
        const updated = updateVideoList(videos, body);
        await saveVideos(env, updated, sha, body.operation);
        return jsonResponse({ videos: updated, deployment: 'started' }, 200, origin);
      }

      if (url.pathname === '/api/republish' && request.method === 'POST') {
        await republish(env);
        return jsonResponse({ deployment: 'started' }, 202, origin);
      }

      return jsonResponse({ error: 'Method not allowed.' }, 405, origin);
    } catch (error) {
      const status = error instanceof ClientError ? error.status : 502;
      if (status === 502) console.error(error);
      return jsonResponse({ error: error instanceof Error ? error.message : 'The request failed.' }, status, origin);
    }
  },
};
