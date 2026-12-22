import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseVideoId, updateVideoList } from '../pages/video-list.mjs';

const list = ['aaaaaaaaaaa', 'bbbbbbbbbbb', 'ccccccccccc'];

test('reads video IDs from YouTube URLs and rejects other sites', () => {
  for (const url of ['https://youtu.be/AbC123_-xyz?t=10', 'https://www.youtube.com/watch?v=AbC123_-xyz', 'https://youtube.com/shorts/AbC123_-xyz', ' AbC123_-xyz ']) {
    assert.equal(parseVideoId(url), 'AbC123_-xyz');
  }
  assert.throws(() => parseVideoId('https://youtube.com.example/watch?v=AbC123_-xyz'), /Enter a YouTube video URL/);
});

test('adds, edits in place, removes and moves videos', () => {
  assert.deepEqual(updateVideoList(list, { operation: 'add', video: 'https://youtu.be/AbC123_-xyz' }), [...list, 'AbC123_-xyz']);
  assert.deepEqual(updateVideoList(list, { operation: 'edit', original: 'bbbbbbbbbbb', video: 'AbC123_-xyz' }), ['aaaaaaaaaaa', 'AbC123_-xyz', 'ccccccccccc']);
  assert.deepEqual(updateVideoList(list, { operation: 'remove', video: 'aaaaaaaaaaa' }), ['bbbbbbbbbbb', 'ccccccccccc']);
  assert.deepEqual(updateVideoList(list, { operation: 'move', video: 'ccccccccccc', position: 0 }), ['ccccccccccc', 'aaaaaaaaaaa', 'bbbbbbbbbbb']);
  assert.deepEqual(updateVideoList(list, { operation: 'move', video: 'aaaaaaaaaaa', position: 2 }), ['bbbbbbbbbbb', 'ccccccccccc', 'aaaaaaaaaaa']);
});

test('rejects duplicates, missing videos, unchanged edits and out-of-range moves', () => {
  for (const [body, message] of [
    [{ operation: 'add', video: 'aaaaaaaaaaa' }, /already on the list/],
    [{ operation: 'edit', original: 'aaaaaaaaaaa', video: 'bbbbbbbbbbb' }, /already on the list/],
    [{ operation: 'edit', original: 'aaaaaaaaaaa', video: 'aaaaaaaaaaa' }, /different video/],
    [{ operation: 'edit', original: 'zzzzzzzzzzz', video: 'AbC123_-xyz' }, /not on the list/],
    [{ operation: 'remove', video: 'zzzzzzzzzzz' }, /not on the list/],
    [{ operation: 'move', video: 'aaaaaaaaaaa', position: 3 }, /position/],
    [{ operation: 'move', video: 'aaaaaaaaaaa', position: '1' }, /position/],
  ]) {
    assert.throws(() => updateVideoList(list, body), message);
  }
});
