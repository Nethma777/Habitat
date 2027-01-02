import { api } from '../accounts/api.js';

const MAX_BYTES = 10 * 1024 * 1024;
export const PHOTO_TYPES = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif';

// Some computers do not know what a HEIC file is and give it no type, so its name counts too. The server checks what is inside.
export function photoProblem({ type, name = '', size }) {
  if (!/^image\//.test(type) && !/\.hei[cf]$/i.test(name)) return 'This is not a photo. Choose a JPG, PNG, WebP or HEIC picture.';
  if (size > MAX_BYTES) return 'This photo is over 10 MB. Choose a smaller one.';
  return null;
}

// Some hosting takes at most 4.5 MB at a time, so a bigger photo is drawn again, smaller, on the phone itself.
// 2000 is also the longest side the server keeps, so the page looks the same.
const SENDS_AT_MOST = 4 * 1024 * 1024;
const LONGEST_SIDE = 2000;
export async function makeSmaller(file) {
  if (file.size <= SENDS_AT_MOST) return file;
  let smaller;
  try {
    const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    const paper = canvas.getContext('2d');
    paper.fillStyle = '#fff'; // JPG has no see-through parts
    paper.fillRect(0, 0, canvas.width, canvas.height);
    paper.drawImage(picture, 0, 0, canvas.width, canvas.height);
    picture.close();
    smaller = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  } catch { /* this browser cannot open this kind of photo */ }
  if (!smaller || smaller.size > SENDS_AT_MOST) throw new Error('This photo is too big to send from this browser. Choose one under 4 MB.');
  return smaller;
}

// Puts a photo in the person's private storage. The answer has its number, its size and the space used.
export async function sendPhoto(file) {
  const problem = photoProblem(file);
  if (problem) throw new Error(problem);
  return api('POST', '/photos', await makeSmaller(file));
}

// Older pages hold the picture itself. Newer ones hold its number, and the server only shows it to its owner.
export const photoUrl = ({ photoId, src }) => src ?? `/api/photos/${photoId}`;

// Words for how much space is used, and whether it is nearly full.
export function spaceWords({ used, limit }) {
  const mb = (bytes) => Math.ceil(bytes / 1024 / 1024);
  return { words: `${mb(used)} of ${mb(limit)} MB used`, isNearlyFull: used >= limit * 0.8 };
}
