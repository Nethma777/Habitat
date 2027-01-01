import { Worker } from 'node:worker_threads';
import sharp from 'sharp';

const LONGEST_SIDE = 2000;
const MOST_DOTS = 60_000_000; // a small file can unfold into an enormous picture
const HEIC_TIME = 30_000;

export class PhotoProblem extends Error {}
const notAPhoto = () => new PhotoProblem('This photo could not be opened. Choose a JPG, PNG, WebP or HEIC picture.');
const tooLarge = () => new PhotoProblem('This picture is too large to open. Choose a smaller one.');

// Every real photo starts with fixed letters. The name of a file proves nothing, because anyone can change it.
function kindOf(bytes) {
  const letters = (from, to) => bytes.toString('latin1', from, to);
  if (bytes.length < 16) return null;
  if (letters(0, 3) === '\xff\xd8\xff') return 'jpeg';
  if (letters(0, 8) === '\x89PNG\r\n\x1a\n') return 'png';
  if (letters(0, 4) === 'RIFF' && letters(8, 12) === 'WEBP') return 'webp';
  if (letters(4, 8) === 'ftyp' && ['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1'].includes(letters(8, 12))) return 'heic';
  return null;
}

const openHeic = (bytes) =>
  new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./heicWorker.js', import.meta.url), { workerData: { bytes, mostDots: MOST_DOTS }, stdout: true, stderr: true });
    const timer = setTimeout(() => worker.terminate(), HEIC_TIME);
    worker.once('message', (picture) => (picture.tooLarge ? reject(tooLarge()) : resolve(picture)));
    worker.once('error', () => reject(notAPhoto()));
    worker.once('exit', () => { clearTimeout(timer); reject(notAPhoto()); }); // does nothing after an answer
  });

async function prepare(bytes) {
  const kind = kindOf(bytes);
  if (!kind) throw notAPhoto();
  let source;
  if (kind === 'heic') {
    const { data, width, height } = await openHeic(bytes);
    source = sharp(data, { raw: { width, height, channels: 4 } });
  } else {
    source = sharp(bytes, { limitInputPixels: false, failOn: 'error' });
    const { width, height } = await source.metadata().catch(() => { throw notAPhoto(); });
    if (width * height > MOST_DOTS) throw tooLarge();
  }
  try {
    // The picture is drawn again as a new file. Hidden details, such as the place, are not copied.
    const { data, info } = await source
      .autoOrient()
      .resize(LONGEST_SIDE, LONGEST_SIDE, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    return { bytes: data, width: info.width, height: info.height };
  } catch {
    throw notAPhoto();
  }
}

// One at a time, so many photos at once cannot use up the computer's memory.
let last = Promise.resolve();
export function preparePhoto(bytes) {
  const mine = last.then(() => prepare(bytes));
  last = mine.catch(() => {});
  return mine;
}
