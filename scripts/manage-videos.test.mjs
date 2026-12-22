import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

function setup(t, videos) {
  const root = mkdtempSync(join(tmpdir(), 'yoga-manage-videos-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'scripts'));
  mkdirSync(join(root, 'public_html'));
  const script = join(root, 'scripts', 'manage-videos.mjs');
  const list = join(root, 'public_html', 'videos.json');
  copyFileSync(new URL('./manage-videos.mjs', import.meta.url), script);
  writeFileSync(list, JSON.stringify(videos));
  return {
    run: (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' }),
    read: () => JSON.parse(readFileSync(list, 'utf8')),
  };
}

test('adds a YouTube URL and removes the same video by ID without reordering other entries', (t) => {
  const videos = ['aaaaaaaaaaa', 'bbbbbbbbbbb'];
  const { run, read } = setup(t, videos);
  const added = run('add', 'https://youtu.be/AbC123_-xyz?t=10');
  assert.equal(added.status, 0, added.stderr);
  assert.deepEqual(read(), [...videos, 'AbC123_-xyz']);

  const removed = run('remove', 'AbC123_-xyz');
  assert.equal(removed.status, 0, removed.stderr);
  assert.deepEqual(read(), videos);
});

test('rejects invalid URLs, missing input, duplicates, and missing videos without changing the list', (t) => {
  const videos = ['aaaaaaaaaaa'];
  const { run, read } = setup(t, videos);
  for (const [operation, input, message] of [
    ['add', 'https://youtube.com.example/watch?v=AbC123_-xyz', /Enter a YouTube video URL/],
    ['remove', '', /Enter a YouTube video URL/],
    ['add', 'https://www.youtube.com/watch?v=aaaaaaaaaaa', /already on the list/],
    ['remove', 'bbbbbbbbbbb', /not on the list/],
  ]) {
    const result = run(operation, input);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, message);
    assert.deepEqual(read(), videos);
  }
});
