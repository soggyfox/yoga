// Rules for changing the members' video list, used by the admin page.
export const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

export class ClientError extends Error {}

export function parseVideoId(input) {
  const value = input.trim();
  if (VIDEO_ID_PATTERN.test(value)) return value;

  let id;
  if (URL.canParse(value)) {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      if (url.hostname === 'youtu.be') {
        id = /^\/([^/]+)\/?$/.exec(url.pathname)?.[1];
      } else if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)) {
        id = url.pathname === '/watch'
          ? url.searchParams.get('v')
          : /^\/(?:shorts|live)\/([^/]+)\/?$/.exec(url.pathname)?.[1];
      }
    }
  }
  if (!id || !VIDEO_ID_PATTERN.test(id)) {
    throw new ClientError('Enter a YouTube video URL or an 11-character video ID.');
  }
  return id;
}

// body: { operation: 'add' | 'edit' | 'remove' | 'move', video, original? (edit), position? (move) }
export function updateVideoList(videos, { operation, video, original, position }) {
  const videoId = parseVideoId(video);

  if (operation === 'move') {
    if (!videos.includes(videoId)) throw new ClientError('That video is not on the list.');
    if (!Number.isInteger(position) || position < 0 || position >= videos.length) {
      throw new ClientError('Choose a position within the list.');
    }
    const moved = videos.filter((id) => id !== videoId);
    moved.splice(position, 0, videoId);
    return moved;
  }
  if (operation === 'remove') {
    if (!videos.includes(videoId)) throw new ClientError('That video is not on the list.');
    return videos.filter((id) => id !== videoId);
  }
  if (operation === 'edit' && !videos.includes(original)) throw new ClientError('That video is not on the list.');
  if (operation === 'edit' && original === videoId) {
    throw new ClientError('Enter a different video URL or ID to replace this video.');
  }
  if (videos.includes(videoId)) throw new ClientError('That video is already on the list.');
  if (operation === 'add') return [...videos, videoId];
  if (operation === 'edit') return videos.map((id) => id === original ? videoId : id);
  throw new ClientError('Choose add, edit, remove or move.');
}
