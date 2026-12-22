import { readFileSync, writeFileSync } from 'node:fs';

const videoIdPattern = /^[A-Za-z0-9_-]{11}$/;
const videoList = new URL('../public_html/videos.json', import.meta.url);

function getVideoId(input) {
  const value = input.trim();
  if (videoIdPattern.test(value)) return value;

  if (URL.canParse(value)) {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      let id;
      if (url.hostname === 'youtu.be') {
        id = /^\/([^/]+)\/?$/.exec(url.pathname)?.[1];
      } else if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)) {
        id = url.pathname === '/watch'
          ? url.searchParams.get('v')
          : /^\/(?:shorts|live)\/([^/]+)\/?$/.exec(url.pathname)?.[1];
      }
      if (id && videoIdPattern.test(id)) return id;
    }
  }
  throw new Error('Enter a YouTube video URL or an 11-character video ID.');
}

const [operation, input = ''] = process.argv.slice(2);
if (operation !== 'add' && operation !== 'remove') {
  throw new Error('Choose add or remove to update the video list.');
}

const id = getVideoId(input);
const videos = JSON.parse(readFileSync(videoList, 'utf8'));
if (!Array.isArray(videos) || !videos.every((video) => typeof video === 'string' && videoIdPattern.test(video))) {
  throw new Error('videos.json must be a list of YouTube video IDs.');
}

if (operation === 'add' && videos.includes(id)) throw new Error('That video is already on the list.');
if (operation === 'remove' && !videos.includes(id)) throw new Error('That video is not on the list.');

const updated = operation === 'add' ? [...videos, id] : videos.filter((video) => video !== id);
writeFileSync(videoList, `${JSON.stringify(updated, null, 4)}\n`);
console.log(`Video ${operation === 'add' ? 'added' : 'removed'}.`);
