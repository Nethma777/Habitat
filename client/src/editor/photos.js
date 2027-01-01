const MAX_BYTES = 10 * 1024 * 1024;
const MAX_SIDE = 900; // enough for this trial, where photos share a small space on the device

export function photoProblem(file) {
  if (!file.type.startsWith('image/')) return 'This is not a photo. Choose a JPG, PNG or WebP picture.';
  if (file.size > MAX_BYTES) return 'This photo is over 10 MB. Choose a smaller one.';
  return null;
}

export function fitInside(width, height, side) {
  const scale = Math.min(1, side / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

// Redrawing the picture shrinks it and leaves out hidden details such as where it was taken.
export async function readPhoto(file) {
  const problem = photoProblem(file);
  if (problem) throw new Error(problem);
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const size = fitInside(image.naturalWidth, image.naturalHeight, MAX_SIDE);
    const canvas = Object.assign(document.createElement('canvas'), size);
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, size.width, size.height);
    context.drawImage(image, 0, 0, size.width, size.height);
    return { src: canvas.toDataURL('image/jpeg', 0.82), ...size };
  } catch {
    throw new Error("This photo can't be opened here. Save it as a JPG and try again.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
