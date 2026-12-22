// Local preview of the GitHub Pages site, including a stand-in for the video admin Worker.
// Video changes are saved to public_html/videos.json in this working copy; nothing is sent to GitHub.
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ClientError, updateVideoList } from '../workers/video-admin/src/index.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const videoList = join(root, 'public_html', 'videos.json');
const port = Number(process.env.PORT || 8080);
const memberPassword = process.env.MEMBER_PASSWORD || 'member';
const adminPassword = process.env.ADMIN_PASSWORD || 'admin';
const site = mkdtempSync(join(tmpdir(), 'syt-site-'));

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.map': 'application/json',
};

// Mirrors the "Prepare static site" step in .github/workflows/pages.yml.
function build() {
  rmSync(site, { recursive: true, force: true });
  mkdirSync(site);
  for (const dir of ['public_html', 'pages']) {
    for (const file of readdirSync(join(root, dir))) {
      if (file.endsWith('.html')) cpSync(join(root, dir, file), join(site, file));
    }
  }
  cpSync(join(root, 'public_html', 'assets'), join(site, 'assets'), { recursive: true });
  execFileSync(process.execPath, [join(root, 'scripts', 'encrypt-videos.mjs'), videoList, join(site, 'videos.enc.json')], {
    env: { ...process.env, MEMBER_PASSWORD: memberPassword },
    stdio: 'inherit',
  });
}

function readVideos() {
  return JSON.parse(readFileSync(videoList, 'utf8'));
}

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

async function api(req, res, pathname) {
  if (req.headers.authorization !== `Bearer ${adminPassword}`) {
    return send(res, 401, { error: 'Incorrect admin password.' });
  }
  if (pathname === '/api/videos' && req.method === 'GET') return send(res, 200, { videos: readVideos() });
  if (pathname === '/api/videos' && req.method === 'POST') {
    let body;
    try {
      body = JSON.parse(await readBody(req));
    } catch {
      return send(res, 400, { error: 'Request body must be valid JSON.' });
    }
    try {
      const videos = updateVideoList(readVideos(), body);
      writeFileSync(videoList, `${JSON.stringify(videos, null, 4)}\n`);
      build();
      return send(res, 200, { videos, deployment: 'started' });
    } catch (error) {
      if (error instanceof ClientError) return send(res, error.status, { error: error.message });
      throw error;
    }
  }
  if (pathname === '/api/republish' && req.method === 'POST') {
    build();
    return send(res, 202, { deployment: 'started' });
  }
  return send(res, 404, { error: 'Not found.' });
}

function serveFile(res, pathname) {
  if (pathname === '/manage-videos-config.js') {
    return send(res, 200, 'window.SYT_VIDEO_ADMIN_API = location.origin;\n', types['.js']);
  }
  // GitHub Pages serves "/login" from login.html and "/" from index.html.
  const candidates = pathname.endsWith('/') ? [`${pathname}index.html`] : [pathname, `${pathname}.html`];
  for (const candidate of candidates) {
    const file = resolve(site, `.${decodeURIComponent(candidate)}`);
    if (file !== site && !file.startsWith(site + sep)) return send(res, 403, 'Forbidden', 'text/plain');
    if (existsSync(file) && statSync(file).isFile()) {
      return send(res, 200, readFileSync(file), types[extname(file).toLowerCase()] || 'application/octet-stream');
    }
  }
  return send(res, 404, 'Not found', 'text/plain');
}

build();
createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, `http://${req.headers.host}`);
    if (pathname.startsWith('/api/')) await api(req, res, pathname);
    else serveFile(res, pathname);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) send(res, 500, { error: 'Local server error.' });
  }
}).listen(port, () => {
  console.log(`\nLocal site:     http://localhost:${port}/`);
  console.log(`Members' page:  http://localhost:${port}/login   (password: ${memberPassword})`);
  console.log(`Manage videos:  http://localhost:${port}/manage-videos   (admin password: ${adminPassword})`);
  console.log('Video changes are saved to public_html/videos.json in this working copy, not to GitHub.\n');
});
