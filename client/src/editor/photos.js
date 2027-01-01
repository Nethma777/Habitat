import { api } from '../accounts/api.js';

const MAX_BYTES = 10 * 1024 * 1024;
export const PHOTO_TYPES = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif';

// Some computers do not know what a HEIC file is and give it no type, so its name counts too. The server checks what is inside.
export function photoProblem({ type, name = '', size }) {
  if (!/^image\//.test(type) && !/\.hei[cf]$/i.test(name)) return 'This is not a photo. Choose a JPG, PNG, WebP or HEIC picture.';
  if (size > MAX_BYTES) return 'This photo is over 10 MB. Choose a smaller one.';
  return null;
}

// Puts a photo in the person's private storage. The answer has its number, its size and the space used.
export async function sendPhoto(file) {
  const problem = photoProblem(file);
  if (problem) throw new Error(problem);
  return api('POST', '/photos', file);
}

// Older pages hold the picture itself. Newer ones hold its number, and the server only shows it to its owner.
export const photoUrl = ({ photoId, src }) => src ?? `/api/photos/${photoId}`;

// Words for how much space is used, and whether it is nearly full.
export function spaceWords({ used, limit }) {
  const mb = (bytes) => Math.ceil(bytes / 1024 / 1024);
  return { words: `${mb(used)} of ${mb(limit)} MB used`, isNearlyFull: used >= limit * 0.8 };
}
