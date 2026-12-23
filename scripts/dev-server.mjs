// Local preview of the GitHub Pages site. It also stands in for the GitHub API calls the admin page makes,
// so video and member-password changes are saved to public_html/ in this working copy; nothing is sent to GitHub.
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const videoList = join(root, 'public_html', 'videos.json');
const memberPasswordFile = join(root, 'public_html', 'member-password.enc.json');
const port = Number(process.env.PORT || 8080);
const memberPassword = process.env.MEMBER_PASSWORD || 'member';
const adminPassword = process.env.ADMIN_PASSWORD || 'admin';
const repository = 'soggyfox/yoga';
const localToken = 'local-dev-token';
const site = mkdtempSync(join(tmpdir(), 'syt-site-'));

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};

// Mirrors the "Prepare static site" step in .github/workflows/pages.yml.
function build() {
  rmSync(site, { recursive: true, force: true });
  mkdirSync(site);
  for (const [dir, extensions] of [['public_html', ['.html']], ['pages', ['.html', '.mjs']]]) {
    for (const file of readdirSync(join(root, dir))) {
      if (extensions.includes(extname(file))) cpSync(join(root, dir, file), join(site, file));
    }
  }
  cpSync(join(root, 'public_html', 'assets'), join(site, 'assets'), { recursive: true });
  const run = (script, args, env) => execFileSync(process.execPath, [join(root, 'scripts', script), ...args], {
    env: { ...process.env, ...env },
    stdio: 'inherit',
  });
  run('encrypt-videos.mjs', [videoList, join(site, 'videos.enc.json'), memberPasswordFile], {
    MEMBER_PASSWORD: memberPassword,
    ADMIN_PASSWORD: adminPassword,
  });
  run('encrypt-admin.mjs', [join(site, 'admin.enc.json')], {
    ADMIN_PASSWORD: adminPassword,
    ADMIN_GITHUB_TOKEN: localToken,
    GITHUB_REPOSITORY: repository,
    ADMIN_GITHUB_API: '/github',
  });
}

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body === undefined ? undefined : typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

// The subset of the GitHub REST API used by pages/manage-videos.html.
async function fakeGitHub(req, res, pathname) {
  if (req.headers.authorization !== `Bearer ${localToken}`) return send(res, 401, { message: 'Bad credentials' });
  const files = {
    [`/github/repos/${repository}/contents/public_html/videos.json`]: videoList,
    [`/github/repos/${repository}/contents/public_html/member-password.enc.json`]: memberPasswordFile,
  };
  const path = files[pathname];
  if (path) {
    const file = existsSync(path) ? readFileSync(path) : null;
    const sha = file && createHash('sha1').update(file).digest('hex');
    if (req.method === 'GET') return file ? send(res, 200, { content: file.toString('base64'), sha }) : send(res, 404, { message: 'Not Found' });
    if (req.method === 'PUT') {
      const body = await readBody(req);
      if (file && body.sha !== sha) return send(res, 409, { message: 'sha does not match' });
      if (!file && body.sha) return send(res, 422, { message: 'sha given for a new file' });
      writeFileSync(path, Buffer.from(body.content, 'base64'));
      build();
      return send(res, file ? 200 : 201, { commit: { message: body.message } });
    }
  }
  if (pathname === `/github/repos/${repository}/actions/workflows/pages.yml/dispatches` && req.method === 'POST') {
    build();
    return send(res, 204);
  }
  return send(res, 404, { message: 'Not Found' });
}

function serveFile(res, pathname) {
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
    if (pathname.startsWith('/github/')) await fakeGitHub(req, res, pathname);
    else serveFile(res, pathname);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) send(res, 500, { message: 'Local server error.' });
  }
}).listen(port, () => {
  console.log(`\nLocal site:     http://localhost:${port}/`);
  const memberHint = existsSync(memberPasswordFile) ? 'the password set on the admin page' : `password: ${memberPassword}`;
  console.log(`Members' page:  http://localhost:${port}/login   (${memberHint})`);
  console.log(`Manage videos:  http://localhost:${port}/manage-videos   (admin password: ${adminPassword})`);
  console.log('Video changes are saved to public_html/videos.json in this working copy, not to GitHub.\n');
});
